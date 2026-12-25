import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getTodayKey, getTomorrowKey } from '../utils/dateUtils';
import {
  clearAllPhotosFromDb,
  deletePhotoFromDb,
  flushPhotoSyncQueue,
  getAllPhotosFromDb,
  isQuotaExceededError,
  requestPersistentStorage,
  restorePhotosToDb,
} from '../utils/photoDb';
import {
  enqueueSyncOps,
  fetchUserUniverse,
  flushSyncQueue,
  loadSyncQueue,
  mergeCloudWithPendingQueue,
  saveSyncQueue,
} from '../services/cloudSync';
import {
  toDbEntry,
  toDbGoal,
  toDbHabit,
  toDbMood,
  toDbNotebook,
  toDbProfile,
  toDbTask,
} from '../services/mappers';
import { isSupabaseConfigured } from '../lib/supabaseClient';

const STORAGE_KEY_PREFIX = 'dailydo_universe_';
const BACKUP_VERSION = 2;

function getStorageKey(userId) {
  return `${STORAGE_KEY_PREFIX}${userId || 'guest'}`;
}

function makeDefaultDailyTasks() {
  const now = new Date().toISOString();
  const suffix = Math.random().toString(36).slice(2, 6);
  return [
    { id: `dt-water-${suffix}`, title: 'Drink 2L of water', category: 'Health', completedDates: [], createdAt: now, updatedAt: now },
    { id: `dt-exercise-${suffix}`, title: 'Exercise or stretch 20 mins', category: 'Health', completedDates: [], createdAt: now, updatedAt: now },
    { id: `dt-read-${suffix}`, title: 'Read 15 pages', category: 'Personal', completedDates: [], createdAt: now, updatedAt: now },
    { id: `dt-code-${suffix}`, title: 'Practice coding / build something', category: 'Study', completedDates: [], createdAt: now, updatedAt: now },
  ];
}

function makeDefaultHabits() {
  const now = new Date().toISOString();
  const suffix = Math.random().toString(36).slice(2, 6);
  return [
    { id: `hab-1-${suffix}`, name: 'Deep Focus Session', icon: '🎧', color: '#8b5cf6', completedDates: [], createdAt: now, updatedAt: now },
    { id: `hab-2-${suffix}`, name: 'Evening Reflection', icon: '🌙', color: '#22d3ee', completedDates: [], createdAt: now, updatedAt: now },
    { id: `hab-3-${suffix}`, name: 'No Late-Night Doomscroll', icon: '📵', color: '#34d399', completedDates: [], createdAt: now, updatedAt: now },
  ];
}

function makeDefaultGoals() {
  const now = new Date().toISOString();
  const suffix = Math.random().toString(36).slice(2, 6);
  return [
    {
      id: `goal-1-${suffix}`,
      title: 'Build consistency with daily journaling',
      description: 'Write at least a few honest lines every night before sleeping.',
      targetDate: getTomorrowKey(),
      progress: 25,
      category: 'Personal',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function buildInitialState(defaultDisplayName = 'Traveler') {
  return {
    hasOnboarded: false,
    userName: defaultDisplayName || 'Traveler',
    theme: 'midnight-anime',
    lastActiveDate: getTodayKey(),
    notebooks: [],
    entries: [],
    dailyTasks: makeDefaultDailyTasks(),
    normalTasks: [],
    tomorrowTasks: [],
    habits: makeDefaultHabits(),
    moods: {},
    goals: makeDefaultGoals(),
  };
}

function dedupeById(arr) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  return arr.filter((item) => {
    if (!item || typeof item !== 'object' || !item.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export function applyDateRollover(rawState, today = getTodayKey()) {
  const existingNormalIds = new Set((rawState.normalTasks || []).map((t) => t.id));
  const remainingTomorrow = [];
  const promotedToToday = [];

  for (const task of rawState.tomorrowTasks || []) {
    if (task.targetDate && task.targetDate <= today) {
      if (!existingNormalIds.has(task.id)) {
        promotedToToday.push({
          id: task.id,
          title: task.title,
          description: task.description || '',
          priority: task.priority || 'Medium',
          dueDate: today,
          category: task.category || 'General',
          completed: Boolean(task.completed),
          checklist: Array.isArray(task.checklist) ? task.checklist : [],
          createdAt: task.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        existingNormalIds.add(task.id);
      }
    } else {
      remainingTomorrow.push(task);
    }
  }

  if (promotedToToday.length > 0 || rawState.lastActiveDate !== today) {
    return {
      ...rawState,
      lastActiveDate: today,
      normalTasks: [...promotedToToday, ...(rawState.normalTasks || [])],
      tomorrowTasks: remainingTomorrow,
    };
  }
  return rawState;
}

function loadSavedState(storageKey, defaultDisplayName = 'Traveler') {
  const baseState = buildInitialState(defaultDisplayName);
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return baseState;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return baseState;
    return {
      ...baseState,
      ...parsed,
      notebooks: dedupeById(parsed.notebooks),
      entries: dedupeById(parsed.entries),
      dailyTasks: Array.isArray(parsed.dailyTasks) ? dedupeById(parsed.dailyTasks) : baseState.dailyTasks,
      normalTasks: dedupeById(parsed.normalTasks),
      tomorrowTasks: dedupeById(parsed.tomorrowTasks),
      habits: Array.isArray(parsed.habits) ? dedupeById(parsed.habits) : baseState.habits,
      moods: parsed.moods && typeof parsed.moods === 'object' ? parsed.moods : {},
      goals: Array.isArray(parsed.goals) ? dedupeById(parsed.goals) : baseState.goals,
    };
  } catch {
    return baseState;
  }
}

function persistStateToLocalStorage(storageKey, nextState) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(nextState));
    return { ok: true, isQuota: false };
  } catch (err) {
    return { ok: false, isQuota: isQuotaExceededError(err), error: err };
  }
}

function collectReferencedPhotoIds(entries = []) {
  const ids = new Set();
  for (const entry of entries) {
    for (const dec of entry.decorations || []) {
      if (dec.type === 'photo' && dec.photoId) {
        ids.add(dec.photoId);
      }
    }
  }
  return ids;
}

export function validateBackupPayload(jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup format is invalid: expected a JSON object.');
  }

  const hasRecognizedField =
    'notebooks' in parsed ||
    'entries' in parsed ||
    'dailyTasks' in parsed ||
    'normalTasks' in parsed ||
    'theme' in parsed;
  if (!hasRecognizedField) {
    throw new Error('This JSON file does not look like a DAILYDO backup.');
  }

  if (parsed.notebooks !== undefined) {
    if (!Array.isArray(parsed.notebooks)) {
      throw new Error('Invalid backup: "notebooks" must be an array.');
    }
    for (const nb of parsed.notebooks) {
      if (!nb || typeof nb !== 'object' || typeof nb.id !== 'string' || !nb.id.trim()) {
        throw new Error('Invalid backup: every notebook must have a valid "id".');
      }
    }
  }

  if (parsed.entries !== undefined) {
    if (!Array.isArray(parsed.entries)) {
      throw new Error('Invalid backup: "entries" must be an array.');
    }
    const notebookIds = new Set((parsed.notebooks || []).map((n) => n.id));
    for (const entry of parsed.entries) {
      if (!entry || typeof entry !== 'object' || typeof entry.id !== 'string' || !entry.id.trim()) {
        throw new Error('Invalid backup: every diary entry must have a valid "id".');
      }
      if (typeof entry.notebookId !== 'string' || !entry.notebookId.trim()) {
        throw new Error(`Invalid backup: entry "${entry.title || entry.id}" is missing a notebookId.`);
      }
      if (parsed.notebooks && notebookIds.size > 0 && !notebookIds.has(entry.notebookId)) {
        throw new Error(`Invalid backup: entry "${entry.title || entry.id}" references a missing notebook.`);
      }
    }
  }

  const photosObj = parsed.__photos && typeof parsed.__photos === 'object' ? parsed.__photos : {};
  return {
    parsed,
    summary: {
      backupVersion: parsed.backupVersion || 1,
      exportedAt: parsed.exportedAt || null,
      notebooksCount: Array.isArray(parsed.notebooks) ? parsed.notebooks.length : 0,
      entriesCount: Array.isArray(parsed.entries) ? parsed.entries.length : 0,
      tasksCount:
        (Array.isArray(parsed.dailyTasks) ? parsed.dailyTasks.length : 0) +
        (Array.isArray(parsed.normalTasks) ? parsed.normalTasks.length : 0) +
        (Array.isArray(parsed.tomorrowTasks) ? parsed.tomorrowTasks.length : 0),
      photosCount: Object.keys(photosObj).length,
    },
  };
}

const UniverseContext = createContext(null);

export function UniverseProvider({ children, userId, defaultDisplayName = 'Traveler' }) {
  const storageKey = getStorageKey(userId);
  const [state, setState] = useState(() =>
    applyDateRollover(loadSavedState(storageKey, defaultDisplayName))
  );
  const stateRef = useRef(state);
  stateRef.current = state;

  const [storageError, setStorageError] = useState(null);
  const [lastSaveOk, setLastSaveOk] = useState(true);
  const [syncStatus, setSyncStatus] = useState(() =>
    !isSupabaseConfigured ? 'offline' : typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'syncing'
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(() => loadSyncQueue(userId).length);

  const isFirstRender = useRef(true);
  const flushTimerRef = useRef(null);

  const reportStorageError = (title, message, isQuota = false) => {
    setLastSaveOk(false);
    setStorageError({ title, message, isQuota });
  };

  const dismissStorageError = () => setStorageError(null);

  const syncNow = useCallback(async () => {
    if (!userId || !isSupabaseConfigured) {
      setSyncStatus('offline');
      return { ok: false };
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      setPendingSyncCount(loadSyncQueue(userId).length);
      return { ok: false, offline: true };
    }
    setSyncStatus('syncing');
    const [res] = await Promise.all([flushSyncQueue(userId), flushPhotoSyncQueue(userId)]);
    setPendingSyncCount(res.remaining);
    if (res.ok) {
      setSyncStatus('synced');
    } else if (res.offline) {
      setSyncStatus('offline');
    } else {
      setSyncStatus('error');
    }
    return res;
  }, [userId]);

  const queueAndSync = useCallback(
    (ops, immediate = false) => {
      if (!userId || !ops || ops.length === 0) return;
      const updatedQueue = enqueueSyncOps(userId, ops);
      setPendingSyncCount(updatedQueue.length);

      if (!isSupabaseConfigured || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        setSyncStatus('offline');
        return;
      }

      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      if (immediate) {
        syncNow();
      } else {
        setSyncStatus('syncing');
        flushTimerRef.current = setTimeout(() => {
          syncNow();
        }, 500);
      }
    },
    [userId, syncNow]
  );

  // Initial cloud load: flush any pending local queue first, then fetch cloud universe
  useEffect(() => {
    if (!userId || !isSupabaseConfigured) {
      setSyncStatus('offline');
      return;
    }

    let active = true;
    const bootstrapCloud = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      setSyncStatus('syncing');

      // 1. Push any pending offline edits before pulling cloud data
      await flushSyncQueue(userId);
      const remainingQueue = loadSyncQueue(userId);
      if (!active) return;
      setPendingSyncCount(remainingQueue.length);

      // 2. Fetch cloud state
      const cloud = await fetchUserUniverse(userId);
      if (!active) return;

      if (!cloud.ok) {
        setSyncStatus(cloud.offline ? 'offline' : 'error');
        return;
      }

      if (cloud.isNewProfile) {
        // Brand-new cloud account: seed fresh profile + starter tasks/habits/goals
        const seed = buildInitialState(defaultDisplayName);
        const seedOps = [
          { table: 'profiles', action: 'upsert', row: toDbProfile(seed, userId) },
          ...seed.dailyTasks.map((t) => ({ table: 'tasks', action: 'upsert', row: toDbTask(t, 'daily', userId) })),
          ...seed.habits.map((h) => ({ table: 'habits', action: 'upsert', row: toDbHabit(h, userId) })),
          ...seed.goals.map((g) => ({ table: 'goals', action: 'upsert', row: toDbGoal(g, userId) })),
        ];
        setState(seed);
        enqueueSyncOps(userId, seedOps);
        await syncNow();
        return;
      }

      const cloudAsState = {
        ...buildInitialState(defaultDisplayName),
        ...(cloud.profile || {}),
        notebooks: cloud.notebooks,
        entries: cloud.entries,
        dailyTasks: cloud.dailyTasks,
        normalTasks: cloud.normalTasks,
        tomorrowTasks: cloud.tomorrowTasks,
        habits: cloud.habits,
        moods: cloud.moods,
        goals: cloud.goals,
      };

      const merged = mergeCloudWithPendingQueue(
        cloudAsState,
        { ...stateRef.current, userId },
        remainingQueue
      );
      const rolled = applyDateRollover(merged);

      // If rollover promoted tomorrowTasks or updated lastActiveDate, enqueue those updates
      if (rolled !== merged) {
        const promoOps = [
          { table: 'profiles', action: 'upsert', row: toDbProfile(rolled, userId) },
          ...rolled.normalTasks
            .filter((nt) => !(merged.normalTasks || []).some((m) => m.id === nt.id))
            .map((nt) => ({ table: 'tasks', action: 'upsert', row: toDbTask(nt, 'normal', userId) })),
        ];
        enqueueSyncOps(userId, promoOps);
      }

      setState(rolled);
      if (loadSyncQueue(userId).length > 0) {
        await syncNow();
      } else {
        setSyncStatus('synced');
      }
    };

    bootstrapCloud();
    return () => {
      active = false;
    };
  }, [userId, defaultDisplayName, syncNow]);

  // Online/offline listeners + periodic retry for pending ops
  useEffect(() => {
    const handleOnline = () => syncNow();
    const handleOffline = () => setSyncStatus('offline');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const retryTimer = setInterval(() => {
      if (userId && loadSyncQueue(userId).length > 0 && navigator.onLine) {
        syncNow();
      }
    }, 30000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(retryTimer);
    };
  }, [userId, syncNow]);

  // Apply theme to <html data-theme="...">
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme || 'midnight-anime');
  }, [state.theme]);

  // Persist to user-scoped localStorage on state updates and surface quota/write errors
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      const res = persistStateToLocalStorage(storageKey, state);
      if (!res.ok) {
        reportStorageError(
          res.isQuota ? 'Browser Storage Full' : 'Could Not Save Data',
          res.isQuota
            ? 'Your browser localStorage quota is full. Export a backup in Settings and remove old entries or data.'
            : 'DAILYDO could not write to browser storage. Your current session remains in memory.',
          res.isQuota
        );
      }
      return;
    }

    const res = persistStateToLocalStorage(storageKey, state);
    if (res.ok) {
      setLastSaveOk(true);
      setStorageError((prev) => (prev?.source === 'localStorage' ? null : prev));
    } else {
      setLastSaveOk(false);
      setStorageError({
        source: 'localStorage',
        isQuota: res.isQuota,
        title: res.isQuota ? 'Storage Quota Exceeded' : 'Save Failed',
        message: res.isQuota
          ? 'Your browser storage is full, so your latest changes could not be saved to disk. Export a backup in Settings to avoid data loss.'
          : 'Failed to save changes to browser storage. Your current in-memory data is still intact.',
      });
    }
  }, [storageKey, state]);

  // Midnight rollover check every 60s while tab is open
  useEffect(() => {
    const timer = setInterval(() => {
      const today = getTodayKey();
      setState((prev) => {
        const next = applyDateRollover(prev, today);
        if (next !== prev && userId) {
          const ops = [
            { table: 'profiles', action: 'upsert', row: toDbProfile(next, userId) },
            ...next.normalTasks
              .filter((nt) => !prev.normalTasks.some((p) => p.id === nt.id))
              .map((nt) => ({ table: 'tasks', action: 'upsert', row: toDbTask(nt, 'normal', userId) })),
          ];
          queueAndSync(ops, true);
        }
        return next;
      });
    }, 60000);
    return () => clearInterval(timer);
  }, [userId, queueAndSync]);

  const uid = (prefix = 'id') => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  // Theme & User Profile
  const setTheme = (theme) => {
    setState((prev) => {
      const next = { ...prev, theme };
      queueAndSync([{ table: 'profiles', action: 'upsert', row: toDbProfile(next, userId) }], true);
      return next;
    });
  };

  const setUserName = (userName) => {
    setState((prev) => {
      const next = { ...prev, userName };
      queueAndSync([{ table: 'profiles', action: 'upsert', row: toDbProfile(next, userId) }], true);
      return next;
    });
  };

  const completeOnboarding = () => {
    setState((prev) => {
      const next = { ...prev, hasOnboarded: true };
      queueAndSync([{ table: 'profiles', action: 'upsert', row: toDbProfile(next, userId) }], true);
      return next;
    });
    requestPersistentStorage();
  };

  // Notebooks CRUD
  const createNotebook = ({ name, description = '', coverId = 'starry-rooftop', accentColor = '#8b5cf6', theme }) => {
    const now = new Date().toISOString();
    const newNotebook = {
      id: uid('nb'),
      name: name.trim() || 'My Diary',
      description: description.trim(),
      coverId,
      accentColor,
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => {
      const next = {
        ...prev,
        theme: theme || prev.theme,
        notebooks: [newNotebook, ...prev.notebooks],
      };
      const ops = [{ table: 'notebooks', action: 'upsert', row: toDbNotebook(newNotebook, userId) }];
      if (theme && theme !== prev.theme) {
        ops.push({ table: 'profiles', action: 'upsert', row: toDbProfile(next, userId) });
      }
      queueAndSync(ops, true);
      return next;
    });
    return newNotebook;
  };

  const updateNotebook = (id, updates) => {
    setState((prev) => {
      let updatedNb = null;
      const notebooks = prev.notebooks.map((nb) => {
        if (nb.id === id) {
          updatedNb = { ...nb, ...updates, updatedAt: new Date().toISOString() };
          return updatedNb;
        }
        return nb;
      });
      if (updatedNb) {
        queueAndSync([{ table: 'notebooks', action: 'upsert', row: toDbNotebook(updatedNb, userId) }], true);
      }
      return { ...prev, notebooks };
    });
  };

  const deleteNotebook = (id) => {
    const relatedEntries = state.entries.filter((e) => e.notebookId === id);
    relatedEntries.forEach((entry) => {
      (entry.decorations || []).forEach((dec) => {
        if (dec.type === 'photo' && dec.photoId) {
          deletePhotoFromDb(dec.photoId, userId);
        }
      });
    });
    setState((prev) => ({
      ...prev,
      notebooks: prev.notebooks.filter((nb) => nb.id !== id),
      entries: prev.entries.filter((e) => e.notebookId !== id),
    }));
    const ops = [
      ...relatedEntries.map((e) => ({ table: 'diary_entries', action: 'delete', match: { id: e.id } })),
      { table: 'notebooks', action: 'delete', match: { id } },
    ];
    queueAndSync(ops, true);
  };

  // Diary Entries CRUD
  const createEntry = (notebookId, initial = {}) => {
    const now = new Date().toISOString();
    const newEntry = {
      id: uid('entry'),
      notebookId,
      title: initial.title || '',
      content: initial.content || '',
      dateKey: initial.dateKey || getTodayKey(),
      paperStyle: initial.paperStyle || 'lined',
      fontStyle: initial.fontStyle || 'serif',
      createdAt: now,
      updatedAt: now,
      decorations: initial.decorations || [],
    };
    setState((prev) => {
      let updatedNb = null;
      const notebooks = prev.notebooks.map((nb) => {
        if (nb.id === notebookId) {
          updatedNb = { ...nb, updatedAt: now };
          return updatedNb;
        }
        return nb;
      });
      const ops = [{ table: 'diary_entries', action: 'upsert', row: toDbEntry(newEntry, userId) }];
      if (updatedNb) {
        ops.push({ table: 'notebooks', action: 'upsert', row: toDbNotebook(updatedNb, userId) });
      }
      queueAndSync(ops, true);
      return { ...prev, entries: [newEntry, ...prev.entries], notebooks };
    });
    return newEntry;
  };

  const updateEntry = (entryId, updates) => {
    const now = new Date().toISOString();
    setState((prev) => {
      let updatedEntry = null;
      const entries = prev.entries.map((e) => {
        if (e.id === entryId) {
          updatedEntry = { ...e, ...updates, updatedAt: now };
          return updatedEntry;
        }
        return e;
      });
      if (updatedEntry) {
        queueAndSync([{ table: 'diary_entries', action: 'upsert', row: toDbEntry(updatedEntry, userId) }], false);
      }
      return { ...prev, entries };
    });
  };

  const deleteEntry = (entryId) => {
    const target = state.entries.find((e) => e.id === entryId);
    if (target) {
      (target.decorations || []).forEach((dec) => {
        if (dec.type === 'photo' && dec.photoId) {
          deletePhotoFromDb(dec.photoId, userId);
        }
      });
    }
    setState((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== entryId),
    }));
    queueAndSync([{ table: 'diary_entries', action: 'delete', match: { id: entryId } }], true);
  };

  // Daily Recurring Tasks
  const addDailyTask = ({ title, category = 'General' }) => {
    const now = new Date().toISOString();
    const task = {
      id: uid('dt'),
      title: title.trim(),
      category,
      completedDates: [],
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, dailyTasks: [...prev.dailyTasks, task] }));
    queueAndSync([{ table: 'tasks', action: 'upsert', row: toDbTask(task, 'daily', userId) }], true);
  };

  const toggleDailyTask = (id, dateKey = getTodayKey()) => {
    setState((prev) => {
      let updated = null;
      const dailyTasks = prev.dailyTasks.map((t) => {
        if (t.id !== id) return t;
        const exists = t.completedDates.includes(dateKey);
        updated = {
          ...t,
          completedDates: exists ? t.completedDates.filter((d) => d !== dateKey) : [...t.completedDates, dateKey],
          updatedAt: new Date().toISOString(),
        };
        return updated;
      });
      if (updated) {
        queueAndSync([{ table: 'tasks', action: 'upsert', row: toDbTask(updated, 'daily', userId) }], true);
      }
      return { ...prev, dailyTasks };
    });
  };

  const updateDailyTask = (id, updates) => {
    setState((prev) => {
      let updated = null;
      const dailyTasks = prev.dailyTasks.map((t) => {
        if (t.id === id) {
          updated = { ...t, ...updates, updatedAt: new Date().toISOString() };
          return updated;
        }
        return t;
      });
      if (updated) {
        queueAndSync([{ table: 'tasks', action: 'upsert', row: toDbTask(updated, 'daily', userId) }], true);
      }
      return { ...prev, dailyTasks };
    });
  };

  const deleteDailyTask = (id) => {
    setState((prev) => ({
      ...prev,
      dailyTasks: prev.dailyTasks.filter((t) => t.id !== id),
    }));
    queueAndSync([{ table: 'tasks', action: 'delete', match: { id } }], true);
  };

  // Normal One-Time Tasks
  const addNormalTask = ({ title, description = '', priority = 'Medium', dueDate = getTodayKey(), category = 'General' }) => {
    const now = new Date().toISOString();
    const task = {
      id: uid('nt'),
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate,
      category,
      completed: false,
      completedAt: null,
      checklist: [],
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, normalTasks: [task, ...prev.normalTasks] }));
    queueAndSync([{ table: 'tasks', action: 'upsert', row: toDbTask(task, 'normal', userId) }], true);
  };

  const toggleNormalTask = (id) => {
    setState((prev) => {
      let updated = null;
      const normalTasks = prev.normalTasks.map((t) => {
        if (t.id === id) {
          const now = new Date().toISOString();
          updated = { ...t, completed: !t.completed, completedAt: !t.completed ? now : null, updatedAt: now };
          return updated;
        }
        return t;
      });
      if (updated) {
        queueAndSync([{ table: 'tasks', action: 'upsert', row: toDbTask(updated, 'normal', userId) }], true);
      }
      return { ...prev, normalTasks };
    });
  };

  const updateNormalTask = (id, updates) => {
    setState((prev) => {
      let updated = null;
      const normalTasks = prev.normalTasks.map((t) => {
        if (t.id === id) {
          updated = { ...t, ...updates, updatedAt: new Date().toISOString() };
          return updated;
        }
        return t;
      });
      if (updated) {
        queueAndSync([{ table: 'tasks', action: 'upsert', row: toDbTask(updated, 'normal', userId) }], true);
      }
      return { ...prev, normalTasks };
    });
  };

  const deleteNormalTask = (id) => {
    setState((prev) => ({
      ...prev,
      normalTasks: prev.normalTasks.filter((t) => t.id !== id),
    }));
    queueAndSync([{ table: 'tasks', action: 'delete', match: { id } }], true);
  };

  // Tomorrow's Tasks
  const addTomorrowTask = ({ title, description = '', priority = 'Medium', category = 'General', checklist = [] }) => {
    const now = new Date().toISOString();
    const task = {
      id: uid('tm'),
      title: title.trim(),
      description: description.trim(),
      priority,
      category,
      completed: false,
      targetDate: getTomorrowKey(),
      checklist,
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, tomorrowTasks: [task, ...prev.tomorrowTasks] }));
    queueAndSync([{ table: 'tasks', action: 'upsert', row: toDbTask(task, 'tomorrow', userId) }], true);
  };

  const updateTomorrowTask = (id, updates) => {
    setState((prev) => {
      let updated = null;
      const tomorrowTasks = prev.tomorrowTasks.map((t) => {
        if (t.id === id) {
          updated = { ...t, ...updates, updatedAt: new Date().toISOString() };
          return updated;
        }
        return t;
      });
      if (updated) {
        queueAndSync([{ table: 'tasks', action: 'upsert', row: toDbTask(updated, 'tomorrow', userId) }], true);
      }
      return { ...prev, tomorrowTasks };
    });
  };

  const toggleTomorrowTask = (id) => {
    setState((prev) => {
      let updated = null;
      const tomorrowTasks = prev.tomorrowTasks.map((t) => {
        if (t.id === id) {
          updated = { ...t, completed: !t.completed, updatedAt: new Date().toISOString() };
          return updated;
        }
        return t;
      });
      if (updated) {
        queueAndSync([{ table: 'tasks', action: 'upsert', row: toDbTask(updated, 'tomorrow', userId) }], true);
      }
      return { ...prev, tomorrowTasks };
    });
  };

  const deleteTomorrowTask = (id) => {
    setState((prev) => ({
      ...prev,
      tomorrowTasks: prev.tomorrowTasks.filter((t) => t.id !== id),
    }));
    queueAndSync([{ table: 'tasks', action: 'delete', match: { id } }], true);
  };

  const moveIncompleteTodayToTomorrow = () => {
    const today = getTodayKey();
    const tomorrow = getTomorrowKey();
    setState((prev) => {
      const toMove = prev.normalTasks.filter((t) => !t.completed && (!t.dueDate || t.dueDate <= today));
      if (toMove.length === 0) return prev;
      const movedIds = new Set(toMove.map((t) => t.id));
      const now = new Date().toISOString();
      const newTomorrow = toMove.map((t) => ({
        id: uid('tm'),
        title: t.title,
        description: t.description || '',
        priority: t.priority || 'Medium',
        category: t.category || 'General',
        completed: false,
        targetDate: tomorrow,
        checklist: Array.isArray(t.checklist) ? t.checklist : [],
        createdAt: now,
        updatedAt: now,
      }));
      const ops = [
        ...toMove.map((t) => ({ table: 'tasks', action: 'delete', match: { id: t.id } })),
        ...newTomorrow.map((tm) => ({ table: 'tasks', action: 'upsert', row: toDbTask(tm, 'tomorrow', userId) })),
      ];
      queueAndSync(ops, true);
      return {
        ...prev,
        normalTasks: prev.normalTasks.filter((t) => !movedIds.has(t.id)),
        tomorrowTasks: [...newTomorrow, ...prev.tomorrowTasks],
      };
    });
  };

  const moveSingleNormalToTomorrow = (id) => {
    const tomorrow = getTomorrowKey();
    setState((prev) => {
      const target = prev.normalTasks.find((t) => t.id === id);
      if (!target) return prev;
      const now = new Date().toISOString();
      const moved = {
        id: uid('tm'),
        title: target.title,
        description: target.description || '',
        priority: target.priority || 'Medium',
        category: target.category || 'General',
        completed: false,
        targetDate: tomorrow,
        checklist: Array.isArray(target.checklist) ? target.checklist : [],
        createdAt: now,
        updatedAt: now,
      };
      queueAndSync(
        [
          { table: 'tasks', action: 'delete', match: { id } },
          { table: 'tasks', action: 'upsert', row: toDbTask(moved, 'tomorrow', userId) },
        ],
        true
      );
      return {
        ...prev,
        normalTasks: prev.normalTasks.filter((t) => t.id !== id),
        tomorrowTasks: [moved, ...prev.tomorrowTasks],
      };
    });
  };

  // Habits
  const addHabit = ({ name, icon = '✨', color = '#8b5cf6' }) => {
    const now = new Date().toISOString();
    const habit = {
      id: uid('hab'),
      name: name.trim(),
      icon,
      color,
      completedDates: [],
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, habits: [...prev.habits, habit] }));
    queueAndSync([{ table: 'habits', action: 'upsert', row: toDbHabit(habit, userId) }], true);
  };

  const toggleHabitDate = (id, dateKey = getTodayKey()) => {
    setState((prev) => {
      let updated = null;
      const habits = prev.habits.map((h) => {
        if (h.id !== id) return h;
        const has = h.completedDates.includes(dateKey);
        updated = {
          ...h,
          completedDates: has ? h.completedDates.filter((d) => d !== dateKey) : [...h.completedDates, dateKey],
          updatedAt: new Date().toISOString(),
        };
        return updated;
      });
      if (updated) {
        queueAndSync([{ table: 'habits', action: 'upsert', row: toDbHabit(updated, userId) }], true);
      }
      return { ...prev, habits };
    });
  };

  const deleteHabit = (id) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
    queueAndSync([{ table: 'habits', action: 'delete', match: { id } }], true);
  };

  // Moods
  const setMoodForDate = (dateKey, mood, note = '') => {
    const rec = { mood, note: note.trim(), updatedAt: new Date().toISOString() };
    setState((prev) => ({
      ...prev,
      moods: { ...prev.moods, [dateKey]: rec },
    }));
    queueAndSync([{ table: 'moods', action: 'upsert', row: toDbMood(dateKey, rec, userId) }], true);
  };

  // Goals
  const addGoal = ({ title, description = '', targetDate = '', category = 'Personal', progress = 0 }) => {
    const now = new Date().toISOString();
    const goal = {
      id: uid('goal'),
      title: title.trim(),
      description: description.trim(),
      targetDate,
      category,
      progress: Number(progress) || 0,
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, goals: [goal, ...prev.goals] }));
    queueAndSync([{ table: 'goals', action: 'upsert', row: toDbGoal(goal, userId) }], true);
  };

  const updateGoal = (id, updates) => {
    setState((prev) => {
      let updated = null;
      const goals = prev.goals.map((g) => {
        if (g.id === id) {
          updated = { ...g, ...updates, updatedAt: new Date().toISOString() };
          return updated;
        }
        return g;
      });
      if (updated) {
        queueAndSync([{ table: 'goals', action: 'upsert', row: toDbGoal(updated, userId) }], false);
      }
      return { ...prev, goals };
    });
  };

  const deleteGoal = (id) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
    queueAndSync([{ table: 'goals', action: 'delete', match: { id } }], true);
  };

  // Export / Import / Reset
  const exportData = async () => {
    const photos = await getAllPhotosFromDb(userId);
    return JSON.stringify(
      {
        backupVersion: BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        ...state,
        __photos: photos,
      },
      null,
      2
    );
  };

  const importData = async (jsonString) => {
    const { parsed } = validateBackupPayload(jsonString);
    const { __photos, backupVersion: _bv, exportedAt: _ea, ...rest } = parsed;

    const base = buildInitialState(defaultDisplayName);
    const nextEntries = dedupeById(rest.entries);
    const candidateState = applyDateRollover({
      ...base,
      ...rest,
      hasOnboarded: typeof rest.hasOnboarded === 'boolean' ? rest.hasOnboarded : true,
      notebooks: dedupeById(rest.notebooks),
      entries: nextEntries,
      dailyTasks: Array.isArray(rest.dailyTasks) ? dedupeById(rest.dailyTasks) : base.dailyTasks,
      normalTasks: dedupeById(rest.normalTasks),
      tomorrowTasks: dedupeById(rest.tomorrowTasks),
      habits: Array.isArray(rest.habits) ? dedupeById(rest.habits) : base.habits,
      goals: Array.isArray(rest.goals) ? dedupeById(rest.goals) : base.goals,
      moods: rest.moods && typeof rest.moods === 'object' && !Array.isArray(rest.moods) ? rest.moods : {},
    });

    if (__photos && typeof __photos === 'object') {
      const photoRes = await restorePhotosToDb(__photos, userId);
      if (!photoRes.ok) {
        throw new Error(
          photoRes.isQuota
            ? 'Not enough browser storage space to import the photos in this backup.'
            : 'Failed to restore photos from this backup.'
        );
      }
    }

    const lsCheck = persistStateToLocalStorage(storageKey, candidateState);
    if (!lsCheck.ok) {
      persistStateToLocalStorage(storageKey, state);
      throw new Error(
        lsCheck.isQuota
          ? 'Backup is too large for browser localStorage. Your existing data was preserved.'
          : 'Could not save imported backup to browser storage. Your existing data was preserved.'
      );
    }

    const oldPhotoIds = collectReferencedPhotoIds(state.entries);
    const newPhotoIds = collectReferencedPhotoIds(nextEntries);
    for (const oldId of oldPhotoIds) {
      if (!newPhotoIds.has(oldId)) {
        await deletePhotoFromDb(oldId, userId);
      }
    }

    // Queue cloud deletions for removed records + upserts for imported records
    const deleteOps = [
      ...state.entries.filter((e) => !nextEntries.some((n) => n.id === e.id)).map((e) => ({ table: 'diary_entries', action: 'delete', match: { id: e.id } })),
      ...state.notebooks.filter((nb) => !candidateState.notebooks.some((n) => n.id === nb.id)).map((nb) => ({ table: 'notebooks', action: 'delete', match: { id: nb.id } })),
      ...state.dailyTasks.filter((t) => !candidateState.dailyTasks.some((n) => n.id === t.id)).map((t) => ({ table: 'tasks', action: 'delete', match: { id: t.id } })),
      ...state.normalTasks.filter((t) => !candidateState.normalTasks.some((n) => n.id === t.id)).map((t) => ({ table: 'tasks', action: 'delete', match: { id: t.id } })),
      ...state.tomorrowTasks.filter((t) => !candidateState.tomorrowTasks.some((n) => n.id === t.id)).map((t) => ({ table: 'tasks', action: 'delete', match: { id: t.id } })),
      ...state.habits.filter((h) => !candidateState.habits.some((n) => n.id === h.id)).map((h) => ({ table: 'habits', action: 'delete', match: { id: h.id } })),
      ...state.goals.filter((g) => !candidateState.goals.some((n) => n.id === g.id)).map((g) => ({ table: 'goals', action: 'delete', match: { id: g.id } })),
    ];
    const upsertOps = [
      { table: 'profiles', action: 'upsert', row: toDbProfile(candidateState, userId) },
      ...candidateState.notebooks.map((nb) => ({ table: 'notebooks', action: 'upsert', row: toDbNotebook(nb, userId) })),
      ...candidateState.entries.map((e) => ({ table: 'diary_entries', action: 'upsert', row: toDbEntry(e, userId) })),
      ...candidateState.dailyTasks.map((t) => ({ table: 'tasks', action: 'upsert', row: toDbTask(t, 'daily', userId) })),
      ...candidateState.normalTasks.map((t) => ({ table: 'tasks', action: 'upsert', row: toDbTask(t, 'normal', userId) })),
      ...candidateState.tomorrowTasks.map((t) => ({ table: 'tasks', action: 'upsert', row: toDbTask(t, 'tomorrow', userId) })),
      ...candidateState.habits.map((h) => ({ table: 'habits', action: 'upsert', row: toDbHabit(h, userId) })),
      ...candidateState.goals.map((g) => ({ table: 'goals', action: 'upsert', row: toDbGoal(g, userId) })),
      ...Object.entries(candidateState.moods).map(([dk, rec]) => ({ table: 'moods', action: 'upsert', row: toDbMood(dk, rec, userId) })),
    ];

    setLastSaveOk(true);
    setStorageError(null);
    setState(candidateState);
    queueAndSync([...deleteOps, ...upsertOps], true);
  };

  const resetUniverse = async () => {
    const prev = stateRef.current;
    await clearAllPhotosFromDb(userId);
    try {
      localStorage.removeItem(storageKey);
      saveSyncQueue(userId, []);
    } catch {
      // ignore
    }

    const fresh = buildInitialState(defaultDisplayName);
    const ops = [
      ...prev.entries.map((e) => ({ table: 'diary_entries', action: 'delete', match: { id: e.id } })),
      ...prev.notebooks.map((nb) => ({ table: 'notebooks', action: 'delete', match: { id: nb.id } })),
      ...[...prev.dailyTasks, ...prev.normalTasks, ...prev.tomorrowTasks].map((t) => ({ table: 'tasks', action: 'delete', match: { id: t.id } })),
      ...prev.habits.map((h) => ({ table: 'habits', action: 'delete', match: { id: h.id } })),
      ...prev.goals.map((g) => ({ table: 'goals', action: 'delete', match: { id: g.id } })),
      ...Object.keys(prev.moods || {}).map((dk) => ({ table: 'moods', action: 'delete', match: { date_key: dk } })),
      { table: 'profiles', action: 'upsert', row: toDbProfile(fresh, userId) },
      ...fresh.dailyTasks.map((t) => ({ table: 'tasks', action: 'upsert', row: toDbTask(t, 'daily', userId) })),
      ...fresh.habits.map((h) => ({ table: 'habits', action: 'upsert', row: toDbHabit(h, userId) })),
      ...fresh.goals.map((g) => ({ table: 'goals', action: 'upsert', row: toDbGoal(g, userId) })),
    ];

    setLastSaveOk(true);
    setStorageError(null);
    setState(fresh);
    queueAndSync(ops, true);
  };

  // Flush pending queue before user signs out so no changes are lost
  const flushBeforeSignOut = async () => {
    if (flushTimerRef.current) {
      clearTimeout(flushTimerRef.current);
    }
    return syncNow();
  };

  const todayStats = useMemo(() => {
    const today = getTodayKey();
    const dailyTotal = state.dailyTasks.length;
    const dailyDone = state.dailyTasks.filter((t) => t.completedDates.includes(today)).length;
    const todayNormal = state.normalTasks.filter((t) => !t.dueDate || t.dueDate <= today);
    const normalTotal = todayNormal.length;
    const normalDone = todayNormal.filter((t) => t.completed).length;

    const total = dailyTotal + normalTotal;
    const done = dailyDone + normalDone;
    const percentage = total === 0 ? 0 : Math.round((done / total) * 100);
    return {
      dailyTotal,
      dailyDone,
      normalTotal,
      normalDone,
      total,
      done,
      percentage,
      allDone: total > 0 && done === total,
    };
  }, [state.dailyTasks, state.normalTasks]);

  const value = {
    userId,
    state,
    todayStats,
    lastSaveOk,
    storageError,
    syncStatus,
    pendingSyncCount,
    syncNow,
    flushBeforeSignOut,
    reportStorageError,
    dismissStorageError,
    setTheme,
    setUserName,
    completeOnboarding,
    createNotebook,
    updateNotebook,
    deleteNotebook,
    createEntry,
    updateEntry,
    deleteEntry,
    addDailyTask,
    toggleDailyTask,
    updateDailyTask,
    deleteDailyTask,
    addNormalTask,
    toggleNormalTask,
    updateNormalTask,
    deleteNormalTask,
    addTomorrowTask,
    updateTomorrowTask,
    toggleTomorrowTask,
    deleteTomorrowTask,
    moveIncompleteTodayToTomorrow,
    moveSingleNormalToTomorrow,
    addHabit,
    toggleHabitDate,
    deleteHabit,
    setMoodForDate,
    addGoal,
    updateGoal,
    deleteGoal,
    exportData,
    importData,
    resetUniverse,
  };

  return <UniverseContext.Provider value={value}>{children}</UniverseContext.Provider>;
}

export function useUniverse() {
  const ctx = useContext(UniverseContext);
  if (!ctx) throw new Error('useUniverse must be used inside UniverseProvider');
  return ctx;
}
