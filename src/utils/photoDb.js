// IndexedDB + fallback helper for persisting uploaded Polaroid photos locally
const DB_NAME = 'dailydo_media_db';
const STORE_NAME = 'photos';
const DB_VERSION = 1;
const FALLBACK_PREFIX = 'dailydo_photo_';

export function isQuotaExceededError(err) {
  if (!err) return false;
  return (
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    err.code === 22 ||
    err.code === 1014
  );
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

export async function savePhotoToDb(id, blobOrDataUrl) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blobOrDataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    });
    return { ok: true, storage: 'indexeddb' };
  } catch (idbErr) {
    // Fallback to localStorage if IndexedDB fails
    try {
      const str =
        typeof blobOrDataUrl === 'string'
          ? blobOrDataUrl
          : await blobToDataUrl(blobOrDataUrl);
      localStorage.setItem(`${FALLBACK_PREFIX}${id}`, str);
      return { ok: true, storage: 'localStorage' };
    } catch (lsErr) {
      return {
        ok: false,
        error: lsErr || idbErr,
        isQuota: isQuotaExceededError(lsErr) || isQuotaExceededError(idbErr),
      };
    }
  }
}

export async function getPhotoFromDb(id) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || localStorage.getItem(`${FALLBACK_PREFIX}${id}`) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return localStorage.getItem(`${FALLBACK_PREFIX}${id}`) || null;
  }
}

/**
 * Returns { url, isObjectUrl } so callers can display both Blob records and
 * legacy base64 data URLs, and safely revoke object URLs on unmount.
 */
export async function getPhotoRenderUrl(id) {
  const raw = await getPhotoFromDb(id);
  if (!raw) return null;
  if (raw instanceof Blob) {
    return { url: URL.createObjectURL(raw), isObjectUrl: true };
  }
  if (typeof raw === 'string') {
    return { url: raw, isObjectUrl: false };
  }
  return null;
}

export async function deletePhotoFromDb(id) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(`${FALLBACK_PREFIX}${id}`);
  } catch {
    // ignore
  }
}

export async function clearAllPhotosFromDb() {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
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
      if (k && k.startsWith(FALLBACK_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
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

export async function getAllPhotosFromDb() {
  const photos = {};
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
          rawItems.push([cursor.key, cursor.value]);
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
    // ignore IndexedDB read errors and still check localStorage fallback
  }

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(FALLBACK_PREFIX)) {
        const id = k.replace(FALLBACK_PREFIX, '');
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

export async function restorePhotosToDb(photoMap = {}) {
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
    const res = await savePhotoToDb(id, payload);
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
