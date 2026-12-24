import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getTodayKey, getTomorrowKey } from '../utils/dateUtils';
import {
  clearAllPhotosFromDb,
  deletePhotoFromDb,
  getAllPhotosFromDb,
  isQuotaExceededError,
  requestPersistentStorage,
  restorePhotosToDb,
} from '../utils/photoDb';

const STORAGE_KEY = 'dailydo_universe_v1';
const BACKUP_VERSION = 2;

const defaultDailyTasks = [
  { id: 'dt-water', title: 'Drink 2L of water', category: 'Health', completedDates: [], createdAt: new Date().toISOString() },
  { id: 'dt-exercise', title: 'Exercise or stretch 20 mins', category: 'Health', completedDates: [], createdAt: new Date().toISOString() },
  { id: 'dt-read', title: 'Read 15 pages', category: 'Personal', completedDates: [], createdAt: new Date().toISOString() },
  { id: 'dt-code', title: 'Practice coding / build something', category: 'Study', completedDates: [], createdAt: new Date().toISOString() },
];

const defaultHabits = [
  { id: 'hab-1', name: 'Deep Focus Session', icon: '🎧', color: '#8b5cf6', completedDates: [], createdAt: new Date().toISOString() },
  { id: 'hab-2', name: 'Evening Reflection', icon: '🌙', color: '#22d3ee', completedDates: [], createdAt: new Date().toISOString() },
  { id: 'hab-3', name: 'No Late-Night Doomscroll', icon: '📵', color: '#34d399', completedDates: [], createdAt: new Date().toISOString() },
];

const initialState = {
  hasOnboarded: false,
  userName: 'Traveler',
  theme: 'midnight-anime',
  lastActiveDate: getTodayKey(),
  notebooks: [],
  entries: [],
  dailyTasks: defaultDailyTasks,
  normalTasks: [],
  tomorrowTasks: [],
  habits: defaultHabits,
  moods: {},
  goals: [
    {
      id: 'goal-1',
      title: 'Build consistency with daily journaling',
      description: 'Write at least a few honest lines every night before sleeping.',
      targetDate: getTomorrowKey(),
      progress: 25,
      category: 'Personal',
      createdAt: new Date().toISOString(),
    },
  ],
};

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

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return initialState;
    return {
      ...initialState,
      ...parsed,
      notebooks: dedupeById(parsed.notebooks),
      entries: dedupeById(parsed.entries),
      dailyTasks: Array.isArray(parsed.dailyTasks) ? dedupeById(parsed.dailyTasks) : defaultDailyTasks,
      normalTasks: dedupeById(parsed.normalTasks),
      tomorrowTasks: dedupeById(parsed.tomorrowTasks),
      habits: Array.isArray(parsed.habits) ? dedupeById(parsed.habits) : defaultHabits,
      moods: parsed.moods && typeof parsed.moods === 'object' ? parsed.moods : {},
      goals: Array.isArray(parsed.goals) ? dedupeById(parsed.goals) : initialState.goals,
    };
  } catch {
    return initialState;
  }
}

function persistStateToLocalStorage(nextState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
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

export function UniverseProvider({ children }) {
  const [state, setState] = useState(() => applyDateRollover(loadSavedState()));
  const [storageError, setStorageError] = useState(null);
  const [lastSaveOk, setLastSaveOk] = useState(true);
  const isFirstRender = useRef(true);

  const reportStorageError = (title, message, isQuota = false) => {
    setLastSaveOk(false);
    setStorageError({ title, message, isQuota });
  };

  const dismissStorageError = () => setStorageError(null);

  // Apply theme to <html data-theme="...">
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme || 'midnight-anime');
  }, [state.theme]);

  // Persist to localStorage on state updates and surface quota/write errors
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      const res = persistStateToLocalStorage(state);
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

    const res = persistStateToLocalStorage(state);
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
  }, [state]);

  // Midnight rollover check every 60s while tab is open
  useEffect(() => {
    const timer = setInterval(() => {
      const today = getTodayKey();
      setState((prev) => applyDateRollover(prev, today));
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const uid = (prefix = 'id') => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  // Theme & User Profile
  const setTheme = (theme) => setState((prev) => ({ ...prev, theme }));
  const setUserName = (userName) => setState((prev) => ({ ...prev, userName }));
  const completeOnboarding = () => {
    setState((prev) => ({ ...prev, hasOnboarded: true }));
    requestPersistentStorage();
  };

  // Notebooks CRUD
  const createNotebook = ({ name, description = '', coverId = 'starry-rooftop', accentColor = '#8b5cf6', theme }) => {
    const newNotebook = {
      id: uid('nb'),
      name: name.trim() || 'My Diary',
      description: description.trim(),
      coverId,
      accentColor,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      theme: theme || prev.theme,
      notebooks: [newNotebook, ...prev.notebooks],
    }));
    return newNotebook;
  };

  const updateNotebook = (id, updates) => {
    setState((prev) => ({
      ...prev,
      notebooks: prev.notebooks.map((nb) =>
        nb.id === id ? { ...nb, ...updates, updatedAt: new Date().toISOString() } : nb
      ),
    }));
  };

  const deleteNotebook = (id) => {
    const relatedEntries = state.entries.filter((e) => e.notebookId === id);
    relatedEntries.forEach((entry) => {
      (entry.decorations || []).forEach((dec) => {
        if (dec.type === 'photo' && dec.photoId) {
          deletePhotoFromDb(dec.photoId);
        }
      });
    });
    setState((prev) => ({
      ...prev,
      notebooks: prev.notebooks.filter((nb) => nb.id !== id),
      entries: prev.entries.filter((e) => e.notebookId !== id),
    }));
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
      createdAt: now,
      updatedAt: now,
      decorations: initial.decorations || [],
    };
    setState((prev) => ({
      ...prev,
      entries: [newEntry, ...prev.entries],
      notebooks: prev.notebooks.map((nb) =>
        nb.id === notebookId ? { ...nb, updatedAt: now } : nb
      ),
    }));
    return newEntry;
  };

  const updateEntry = (entryId, updates) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      entries: prev.entries.map((e) =>
        e.id === entryId ? { ...e, ...updates, updatedAt: now } : e
      ),
    }));
  };

  const deleteEntry = (entryId) => {
    const target = state.entries.find((e) => e.id === entryId);
    if (target) {
      (target.decorations || []).forEach((dec) => {
        if (dec.type === 'photo' && dec.photoId) {
          deletePhotoFromDb(dec.photoId);
        }
      });
    }
    setState((prev) => ({
      ...prev,
      entries: prev.entries.filter((e) => e.id !== entryId),
    }));
  };

  // Daily Recurring Tasks
  const addDailyTask = ({ title, category = 'General' }) => {
    const task = {
      id: uid('dt'),
      title: title.trim(),
      category,
      completedDates: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, dailyTasks: [...prev.dailyTasks, task] }));
  };

  const toggleDailyTask = (id, dateKey = getTodayKey()) => {
    setState((prev) => ({
      ...prev,
      dailyTasks: prev.dailyTasks.map((t) => {
        if (t.id !== id) return t;
        const exists = t.completedDates.includes(dateKey);
        return {
          ...t,
          completedDates: exists
            ? t.completedDates.filter((d) => d !== dateKey)
            : [...t.completedDates, dateKey],
        };
      }),
    }));
  };

  const updateDailyTask = (id, updates) => {
    setState((prev) => ({
      ...prev,
      dailyTasks: prev.dailyTasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  };

  const deleteDailyTask = (id) => {
    setState((prev) => ({
      ...prev,
      dailyTasks: prev.dailyTasks.filter((t) => t.id !== id),
    }));
  };

  // Normal One-Time Tasks
  const addNormalTask = ({ title, description = '', priority = 'Medium', dueDate = getTodayKey(), category = 'General' }) => {
    const task = {
      id: uid('nt'),
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate,
      category,
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, normalTasks: [task, ...prev.normalTasks] }));
  };

  const toggleNormalTask = (id) => {
    setState((prev) => ({
      ...prev,
      normalTasks: prev.normalTasks.map((t) =>
        t.id === id
          ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toISOString() : null }
          : t
      ),
    }));
  };

  const updateNormalTask = (id, updates) => {
    setState((prev) => ({
      ...prev,
      normalTasks: prev.normalTasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  };

  const deleteNormalTask = (id) => {
    setState((prev) => ({
      ...prev,
      normalTasks: prev.normalTasks.filter((t) => t.id !== id),
    }));
  };

  // Tomorrow's Tasks
  const addTomorrowTask = ({ title, description = '', priority = 'Medium', category = 'General', checklist = [] }) => {
    const task = {
      id: uid('tm'),
      title: title.trim(),
      description: description.trim(),
      priority,
      category,
      completed: false,
      targetDate: getTomorrowKey(),
      checklist,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, tomorrowTasks: [task, ...prev.tomorrowTasks] }));
  };

  const updateTomorrowTask = (id, updates) => {
    setState((prev) => ({
      ...prev,
      tomorrowTasks: prev.tomorrowTasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  };

  const toggleTomorrowTask = (id) => {
    setState((prev) => ({
      ...prev,
      tomorrowTasks: prev.tomorrowTasks.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      ),
    }));
  };

  const deleteTomorrowTask = (id) => {
    setState((prev) => ({
      ...prev,
      tomorrowTasks: prev.tomorrowTasks.filter((t) => t.id !== id),
    }));
  };

  const moveIncompleteTodayToTomorrow = () => {
    const today = getTodayKey();
    const tomorrow = getTomorrowKey();
    setState((prev) => {
      const toMove = prev.normalTasks.filter((t) => !t.completed && (!t.dueDate || t.dueDate <= today));
      if (toMove.length === 0) return prev;
      const movedIds = new Set(toMove.map((t) => t.id));
      const newTomorrow = toMove.map((t) => ({
        id: uid('tm'),
        title: t.title,
        description: t.description || '',
        priority: t.priority || 'Medium',
        category: t.category || 'General',
        completed: false,
        targetDate: tomorrow,
        checklist: Array.isArray(t.checklist) ? t.checklist : [],
        createdAt: new Date().toISOString(),
      }));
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
      const moved = {
        id: uid('tm'),
        title: target.title,
        description: target.description || '',
        priority: target.priority || 'Medium',
        category: target.category || 'General',
        completed: false,
        targetDate: tomorrow,
        checklist: Array.isArray(target.checklist) ? target.checklist : [],
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        normalTasks: prev.normalTasks.filter((t) => t.id !== id),
        tomorrowTasks: [moved, ...prev.tomorrowTasks],
      };
    });
  };

  // Habits
  const addHabit = ({ name, icon = '✨', color = '#8b5cf6' }) => {
    const habit = {
      id: uid('hab'),
      name: name.trim(),
      icon,
      color,
      completedDates: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, habits: [...prev.habits, habit] }));
  };

  const toggleHabitDate = (id, dateKey = getTodayKey()) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== id) return h;
        const has = h.completedDates.includes(dateKey);
        return {
          ...h,
          completedDates: has
            ? h.completedDates.filter((d) => d !== dateKey)
            : [...h.completedDates, dateKey],
        };
      }),
    }));
  };

  const deleteHabit = (id) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
  };

  // Moods
  const setMoodForDate = (dateKey, mood, note = '') => {
    setState((prev) => ({
      ...prev,
      moods: {
        ...prev.moods,
        [dateKey]: { mood, note: note.trim(), updatedAt: new Date().toISOString() },
      },
    }));
  };

  // Goals
  const addGoal = ({ title, description = '', targetDate = '', category = 'Personal', progress = 0 }) => {
    const goal = {
      id: uid('goal'),
      title: title.trim(),
      description: description.trim(),
      targetDate,
      category,
      progress: Number(progress) || 0,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, goals: [goal, ...prev.goals] }));
  };

  const updateGoal = (id, updates) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, ...updates } : g)),
    }));
  };

  const deleteGoal = (id) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  };

  // Export / Import / Reset
  const exportData = async () => {
    const photos = await getAllPhotosFromDb();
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

    const nextEntries = dedupeById(rest.entries);
    const candidateState = applyDateRollover({
      ...initialState,
      ...rest,
      hasOnboarded: typeof rest.hasOnboarded === 'boolean' ? rest.hasOnboarded : true,
      notebooks: dedupeById(rest.notebooks),
      entries: nextEntries,
      dailyTasks: Array.isArray(rest.dailyTasks) ? dedupeById(rest.dailyTasks) : defaultDailyTasks,
      normalTasks: dedupeById(rest.normalTasks),
      tomorrowTasks: dedupeById(rest.tomorrowTasks),
      habits: Array.isArray(rest.habits) ? dedupeById(rest.habits) : defaultHabits,
      goals: Array.isArray(rest.goals) ? dedupeById(rest.goals) : initialState.goals,
      moods: rest.moods && typeof rest.moods === 'object' && !Array.isArray(rest.moods) ? rest.moods : {},
    });

    // 1. Restore imported photos first; if this fails, keep existing data intact
    if (__photos && typeof __photos === 'object') {
      const photoRes = await restorePhotosToDb(__photos);
      if (!photoRes.ok) {
        throw new Error(
          photoRes.isQuota
            ? 'Not enough browser storage space to import the photos in this backup.'
            : 'Failed to restore photos from this backup.'
        );
      }
    }

    // 2. Verify localStorage can accept the imported state before replacing React state
    const lsCheck = persistStateToLocalStorage(candidateState);
    if (!lsCheck.ok) {
      persistStateToLocalStorage(state);
      throw new Error(
        lsCheck.isQuota
          ? 'Backup is too large for browser localStorage. Your existing data was preserved.'
          : 'Could not save imported backup to browser storage. Your existing data was preserved.'
      );
    }

    // 3. Clean up orphaned old photos only AFTER successful import
    const oldPhotoIds = collectReferencedPhotoIds(state.entries);
    const newPhotoIds = collectReferencedPhotoIds(nextEntries);
    for (const oldId of oldPhotoIds) {
      if (!newPhotoIds.has(oldId)) {
        await deletePhotoFromDb(oldId);
      }
    }

    setLastSaveOk(true);
    setStorageError(null);
    setState(candidateState);
  };

  const resetUniverse = async () => {
    await clearAllPhotosFromDb();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setLastSaveOk(true);
    setStorageError(null);
    setState({
      ...initialState,
      lastActiveDate: getTodayKey(),
    });
  };

  // Computed Today Progress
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
    state,
    todayStats,
    lastSaveOk,
    storageError,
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
