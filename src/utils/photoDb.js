// IndexedDB + Supabase Storage ('diary-photos') helper for persisting uploaded Polaroid photos
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

const DB_NAME = 'dailydo_media_db';
const STORE_NAME = 'photos';
const DB_VERSION = 1;
const FALLBACK_PREFIX = 'dailydo_photo_';
const PHOTO_QUEUE_PREFIX = 'dailydo_photo_queue_';
const BUCKET_NAME = 'diary-photos';

export function isQuotaExceededError(err) {
  if (!err) return false;
  return (
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    err.code === 22 ||
    err.code === 1014
  );
}

function scopedKey(id, userId) {
  return userId ? `${userId}:${id}` : id;
}

function cloudPath(id, userId) {
  return `${userId}/${id}.jpg`;
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl);
  return res.blob();
}

function loadPhotoQueue(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`${PHOTO_QUEUE_PREFIX}${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePhotoQueue(userId, queue) {
  if (!userId) return;
  try {
    if (!queue || queue.length === 0) {
      localStorage.removeItem(`${PHOTO_QUEUE_PREFIX}${userId}`);
    } else {
      localStorage.setItem(`${PHOTO_QUEUE_PREFIX}${userId}`, JSON.stringify(queue));
    }
  } catch {
    // ignore
  }
}

function enqueuePhotoOp(userId, op) {
  if (!userId) return;
  const queue = loadPhotoQueue(userId).filter((item) => item.id !== op.id);
  queue.push(op);
  savePhotoQueue(userId, queue);
}

async function uploadPhotoToCloud(id, blob, userId) {
  if (!userId || !supabase || !isSupabaseConfigured) return { ok: false, offline: true };
  if (typeof navigator !== 'undefined' && !navigator.onLine) return { ok: false, offline: true };
  try {
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(cloudPath(id, userId), blob, {
        contentType: blob.type || 'image/jpeg',
        upsert: true,
      });
    if (error) throw error;
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err };
  }
}

async function deletePhotoFromCloud(id, userId) {
  if (!userId || !supabase || !isSupabaseConfigured) return { ok: false, offline: true };
  if (typeof navigator !== 'undefined' && !navigator.onLine) return { ok: false, offline: true };
  try {
    const { error } = await supabase.storage.from(BUCKET_NAME).remove([cloudPath(id, userId)]);
    if (error) throw error;
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err };
  }
}

export async function savePhotoToDb(id, blobOrDataUrl, userId = null) {
  const key = scopedKey(id, userId);
  let savedLocal = false;
  let localErr = null;

  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blobOrDataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    });
    savedLocal = true;
  } catch (idbErr) {
    try {
      const str =
        typeof blobOrDataUrl === 'string'
          ? blobOrDataUrl
          : await blobToDataUrl(blobOrDataUrl);
      localStorage.setItem(`${FALLBACK_PREFIX}${key}`, str);
      savedLocal = true;
    } catch (lsErr) {
      localErr = lsErr || idbErr;
    }
  }

  if (!savedLocal) {
    return {
      ok: false,
      error: localErr,
      isQuota: isQuotaExceededError(localErr),
    };
  }

  // Sync photo to private Supabase Storage bucket (or queue if offline)
  if (userId && isSupabaseConfigured) {
    const blob =
      blobOrDataUrl instanceof Blob ? blobOrDataUrl : await dataUrlToBlob(blobOrDataUrl);
    const cloudRes = await uploadPhotoToCloud(id, blob, userId);
    if (!cloudRes.ok) {
      enqueuePhotoOp(userId, { id, action: 'upload' });
    }
  }

  return { ok: true, storage: 'indexeddb' };
}

export async function getPhotoFromDb(id, userId = null) {
  const key = scopedKey(id, userId);
  try {
    const db = await openDb();
    const localVal = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || localStorage.getItem(`${FALLBACK_PREFIX}${key}`) || null);
      req.onerror = () => reject(req.error);
    });
    if (localVal) return localVal;
  } catch {
    const lsVal = localStorage.getItem(`${FALLBACK_PREFIX}${key}`);
    if (lsVal) return lsVal;
  }

  // Fallback to private Supabase Storage bucket (e.g. when opening on a new device)
  if (userId && supabase && isSupabaseConfigured && (typeof navigator === 'undefined' || navigator.onLine)) {
    try {
      const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .download(cloudPath(id, userId));
      if (!error && data) {
        // Cache locally in IndexedDB for future offline access
        try {
          const db = await openDb();
          await new Promise((resolve) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.objectStore(STORE_NAME).put(data, key);
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          });
        } catch {
          // ignore cache write failure
        }
        return data;
      }
    } catch {
      // ignore cloud download failure
    }
  }

  return null;
}

/**
 * Returns { url, isObjectUrl } so callers can display both Blob records and
 * legacy base64 data URLs, and safely revoke object URLs on unmount.
 */
export async function getPhotoRenderUrl(id, userId = null) {
  const raw = await getPhotoFromDb(id, userId);
  if (!raw) return null;
  if (raw instanceof Blob) {
    return { url: URL.createObjectURL(raw), isObjectUrl: true };
  }
  if (typeof raw === 'string') {
    return { url: raw, isObjectUrl: false };
  }
  return null;
}

export async function deletePhotoFromDb(id, userId = null) {
  const key = scopedKey(id, userId);
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(`${FALLBACK_PREFIX}${key}`);
  } catch {
    // ignore
  }

  if (userId && isSupabaseConfigured) {
    const res = await deletePhotoFromCloud(id, userId);
    if (!res.ok) {
      enqueuePhotoOp(userId, { id, action: 'delete' });
    }
  }
}

export async function flushPhotoSyncQueue(userId) {
  if (!userId || !supabase || !isSupabaseConfigured) return { ok: false };
  if (typeof navigator !== 'undefined' && !navigator.onLine) return { ok: false, offline: true };

  const queue = loadPhotoQueue(userId);
  if (queue.length === 0) return { ok: true };

  const remaining = [];
  for (const op of queue) {
    if (op.action === 'delete') {
      const res = await deletePhotoFromCloud(op.id, userId);
      if (!res.ok) remaining.push(op);
    } else if (op.action === 'upload') {
      const raw = await getPhotoFromDb(op.id, userId);
      if (!raw) continue;
      const blob = raw instanceof Blob ? raw : await dataUrlToBlob(raw);
      const res = await uploadPhotoToCloud(op.id, blob, userId);
      if (!res.ok) remaining.push(op);
    }
  }

  savePhotoQueue(userId, remaining);
  return { ok: remaining.length === 0, remaining: remaining.length };
}

export async function clearAllPhotosFromDb(userId = null) {
  const prefix = userId ? `${userId}:` : '';
  const allKeys = [];
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (!userId) {
        store.clear();
      } else {
        const req = store.openCursor();
        req.onsuccess = (ev) => {
          const cursor = ev.target.result;
          if (cursor) {
            if (String(cursor.key).startsWith(prefix)) {
              allKeys.push(String(cursor.key).slice(prefix.length));
              cursor.delete();
            }
            cursor.continue();
          }
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`${FALLBACK_PREFIX}${prefix}`)) {
        keysToRemove.push(k);
        if (userId) {
          allKeys.push(k.slice(`${FALLBACK_PREFIX}${prefix}`.length));
        }
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    if (userId) savePhotoQueue(userId, []);
  } catch {
    // ignore
  }

  if (userId && supabase && isSupabaseConfigured && allKeys.length > 0) {
    try {
      await supabase.storage
        .from(BUCKET_NAME)
        .remove(allKeys.map((id) => cloudPath(id, userId)));
    } catch {
      // ignore
    }
  }
}

export function compressImageFile(file, maxDim = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const ratio = Math.min(1, maxDim / img.width, maxDim / img.height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        if (canvas.toBlob) {
          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                dataUrlToBlob(canvas.toDataURL('image/jpeg', quality)).then(resolve, reject);
              }
            },
            'image/jpeg',
            quality
          );
        } else {
          dataUrlToBlob(canvas.toDataURL('image/jpeg', quality)).then(resolve, reject);
        }
      };
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function getAllPhotosFromDb(userId = null) {
  const photos = {};
  const prefix = userId ? `${userId}:` : '';
  try {
    const db = await openDb();
    const rawItems = [];
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.openCursor();
      req.onsuccess = (ev) => {
        const cursor = ev.target.result;
        if (cursor) {
          const k = String(cursor.key);
          if (!userId || k.startsWith(prefix)) {
            const cleanId = userId ? k.slice(prefix.length) : k;
            rawItems.push([cleanId, cursor.value]);
          }
          cursor.continue();
        } else {
          resolve();
        }
      };
      req.onerror = () => reject(req.error);
    });
    for (const [key, val] of rawItems) {
      if (val instanceof Blob) {
        photos[key] = await blobToDataUrl(val);
      } else if (typeof val === 'string') {
        photos[key] = val;
      }
    }
  } catch {
    // ignore IndexedDB read errors
  }

  try {
    const fullPrefix = `${FALLBACK_PREFIX}${prefix}`;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(fullPrefix)) {
        const id = k.slice(fullPrefix.length);
        if (!photos[id]) {
          photos[id] = localStorage.getItem(k);
        }
      }
    }
  } catch {
    // ignore
  }
  return photos;
}

export async function restorePhotosToDb(photoMap = {}, userId = null) {
  const entries = Object.entries(photoMap);
  for (const [id, dataUrl] of entries) {
    if (!id || typeof dataUrl !== 'string') continue;
    let payload = dataUrl;
    if (dataUrl.startsWith('data:')) {
      try {
        payload = await dataUrlToBlob(dataUrl);
      } catch {
        payload = dataUrl;
      }
    }
    const res = await savePhotoToDb(id, payload, userId);
    if (!res.ok) {
      return res;
    }
  }
  return { ok: true };
}

export async function getStorageEstimate() {
  const supported = typeof navigator !== 'undefined' && Boolean(navigator.storage?.estimate);
  let persisted = null;
  if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
    try {
      persisted = await navigator.storage.persisted();
    } catch {
      persisted = null;
    }
  }

  if (!supported) {
    return { supported: false, usage: 0, quota: 0, percent: 0, persisted };
  }

  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    const percent = quota > 0 ? Math.min(100, Number(((usage / quota) * 100).toFixed(2))) : 0;
    return { supported: true, usage, quota, percent, persisted };
  } catch {
    return { supported: false, usage: 0, quota: 0, percent: 0, persisted };
  }
}

export async function requestPersistentStorage() {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return { supported: false, granted: false };
  }
  try {
    const granted = await navigator.storage.persist();
    return { supported: true, granted };
  } catch {
    return { supported: false, granted: false };
  }
}
