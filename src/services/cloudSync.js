import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  fromDbEntry,
  fromDbGoal,
  fromDbHabit,
  fromDbMood,
  fromDbNotebook,
  fromDbProfile,
  fromDbTask,
} from './mappers';

const QUEUE_PREFIX = 'dailydo_sync_queue_';

function getQueueKey(userId) {
  return `${QUEUE_PREFIX}${userId || 'guest'}`;
}

export function loadSyncQueue(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(getQueueKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSyncQueue(userId, queue) {
  if (!userId) return;
  try {
    if (!queue || queue.length === 0) {
      localStorage.removeItem(getQueueKey(userId));
    } else {
      localStorage.setItem(getQueueKey(userId), JSON.stringify(queue));
    }
  } catch {
    // ignore localStorage quota errors for queue
  }
}

function getOpTargetKey(op) {
  if (op.table === 'moods') {
    return `${op.table}:${op.match?.date_key || op.row?.date_key}`;
  }
  return `${op.table}:${op.match?.id || op.row?.id}`;
}

/**
 * Enqueues a sync operation, coalescing multiple updates to the same record
 * so rapid typing or toggles only sync the latest state.
 */
export function enqueueSyncOps(userId, ops = []) {
  if (!userId || !ops.length) return [];
  const current = loadSyncQueue(userId);
  const next = [...current];

  for (const op of ops) {
    const key = getOpTargetKey(op);
    const existingIdx = next.findIndex((item) => getOpTargetKey(item) === key);
    const stamped = { ...op, queuedAt: new Date().toISOString() };
    if (existingIdx >= 0) {
      next[existingIdx] = stamped;
    } else {
      next.push(stamped);
    }
  }

  saveSyncQueue(userId, next);
  return next;
}

const CONFLICT_TARGETS = {
  profiles: 'id',
  notebooks: 'id,user_id',
  diary_entries: 'id,user_id',
  tasks: 'id,user_id',
  habits: 'id,user_id',
  moods: 'user_id,date_key',
  goals: 'id,user_id',
};

async function executeSyncOp(op, userId) {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, offline: true };
  }

  try {
    if (op.action === 'upsert') {
      const conflictTarget = CONFLICT_TARGETS[op.table];
      if (!conflictTarget) {
        throw new Error(`Unsupported sync table: ${op.table}`);
      }
      const row =
        op.table === 'profiles'
          ? { ...op.row, id: userId }
          : { ...op.row, user_id: userId };
      const { error } = await supabase
        .from(op.table)
        .upsert(row, { onConflict: conflictTarget });
      if (error) throw error;
      return { ok: true };
    }

    if (op.action === 'delete') {
      let query = supabase.from(op.table).delete();
      if (op.table === 'moods') {
        query = query.eq('user_id', userId).eq('date_key', op.match.date_key);
      } else {
        query = query.eq('id', op.match.id).eq('user_id', userId);
      }
      const { error } = await query;
      if (error) throw error;
      return { ok: true };
    }

    return { ok: true };
  } catch (err) {
    const msg = (err?.message || '').toLowerCase();
    const isNetwork =
      (typeof navigator !== 'undefined' && !navigator.onLine) ||
      msg.includes('failed to fetch') ||
      msg.includes('network');
    return { ok: false, offline: isNetwork, error: err };
  }
}

export async function flushSyncQueue(userId) {
  if (!userId || !supabase || !isSupabaseConfigured) {
    return { ok: false, remaining: loadSyncQueue(userId).length, offline: true };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, remaining: loadSyncQueue(userId).length, offline: true };
  }

  const queue = loadSyncQueue(userId);
  if (queue.length === 0) {
    return { ok: true, remaining: 0, offline: false };
  }

  const remaining = [];
  let hitError = null;
  let offline = false;

  for (let i = 0; i < queue.length; i++) {
    const op = queue[i];
    const res = await executeSyncOp(op, userId);
    if (!res.ok) {
      hitError = res.error;
      offline = Boolean(res.offline);
      // Keep this op and all subsequent ops in order
      remaining.push(...queue.slice(i));
      break;
    }
  }

  saveSyncQueue(userId, remaining);
  return {
    ok: remaining.length === 0,
    remaining: remaining.length,
    offline,
    error: hitError,
  };
}

/**
 * Fetches all user-owned tables from Supabase. RLS ensures only auth.uid() rows are returned.
 */
export async function fetchUserUniverse(userId) {
  if (!userId || !supabase || !isSupabaseConfigured) {
    return { ok: false, offline: true };
  }

  try {
    const [
      profileRes,
      notebooksRes,
      entriesRes,
      tasksRes,
      habitsRes,
      moodsRes,
      goalsRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('notebooks').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
      supabase.from('diary_entries').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
      supabase.from('tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      supabase.from('habits').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      supabase.from('moods').select('*').eq('user_id', userId),
      supabase.from('goals').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ]);

    const firstError =
      profileRes.error ||
      notebooksRes.error ||
      entriesRes.error ||
      tasksRes.error ||
      habitsRes.error ||
      moodsRes.error ||
      goalsRes.error;

    if (firstError) throw firstError;

    const allTasks = (tasksRes.data || []).map(fromDbTask);
    const dailyTasks = allTasks.filter((t) => t.kind === 'daily');
    const normalTasks = allTasks.filter((t) => t.kind === 'normal');
    const tomorrowTasks = allTasks.filter((t) => t.kind === 'tomorrow');

    const moods = {};
    for (const row of moodsRes.data || []) {
      const m = fromDbMood(row);
      moods[m.dateKey] = { mood: m.mood, note: m.note, updatedAt: m.updatedAt };
    }

    return {
      ok: true,
      isNewProfile: !profileRes.data,
      profile: fromDbProfile(profileRes.data),
      notebooks: (notebooksRes.data || []).map(fromDbNotebook),
      entries: (entriesRes.data || []).map(fromDbEntry),
      dailyTasks,
      normalTasks,
      tomorrowTasks,
      habits: (habitsRes.data || []).map(fromDbHabit),
      moods,
      goals: (goalsRes.data || []).map(fromDbGoal),
    };
  } catch (err) {
    const msg = (err?.message || '').toLowerCase();
    const offline =
      (typeof navigator !== 'undefined' && !navigator.onLine) ||
      msg.includes('failed to fetch') ||
      msg.includes('network');
    return { ok: false, offline, error: err };
  }
}

/**
 * Merges cloud state with any pending local sync operations so unsynced offline edits
 * are never overwritten by older cloud rows.
 */
export function mergeCloudWithPendingQueue(cloudData, localState, pendingQueue = []) {
  if (!pendingQueue || pendingQueue.length === 0) {
    return cloudData;
  }

  const pendingUpserts = new Map();
  const pendingDeletes = new Set();

  for (const op of pendingQueue) {
    const key = getOpTargetKey(op);
    if (op.action === 'delete') {
      pendingDeletes.add(key);
      pendingUpserts.delete(key);
    } else if (op.action === 'upsert') {
      pendingUpserts.set(key, op);
      pendingDeletes.delete(key);
    }
  }

  const mergeList = (table, cloudList, localList) => {
    const map = new Map();
    for (const item of cloudList) {
      if (!pendingDeletes.has(`${table}:${item.id}`)) {
        map.set(item.id, item);
      }
    }
    for (const localItem of localList) {
      const key = `${table}:${localItem.id}`;
      if (pendingUpserts.has(key)) {
        map.set(localItem.id, localItem);
      }
    }
    return Array.from(map.values());
  };

  const mergedMoods = { ...cloudData.moods };
  for (const [dateKey, rec] of Object.entries(localState.moods || {})) {
    const key = `moods:${dateKey}`;
    if (pendingDeletes.has(key)) {
      delete mergedMoods[dateKey];
    } else if (pendingUpserts.has(key)) {
      mergedMoods[dateKey] = rec;
    }
  }

  const profilePending = pendingUpserts.has(`profiles:${localState.userId || ''}`);

  return {
    ...cloudData,
    userName: profilePending ? localState.userName : cloudData.userName,
    theme: profilePending ? localState.theme : cloudData.theme,
    hasOnboarded: profilePending ? localState.hasOnboarded : cloudData.hasOnboarded,
    lastActiveDate: profilePending ? localState.lastActiveDate : cloudData.lastActiveDate,
    notebooks: mergeList('notebooks', cloudData.notebooks, localState.notebooks || []),
    entries: mergeList('diary_entries', cloudData.entries, localState.entries || []),
    dailyTasks: mergeList('tasks', cloudData.dailyTasks, localState.dailyTasks || []),
    normalTasks: mergeList('tasks', cloudData.normalTasks, localState.normalTasks || []),
    tomorrowTasks: mergeList('tasks', cloudData.tomorrowTasks, localState.tomorrowTasks || []),
    habits: mergeList('habits', cloudData.habits, localState.habits || []),
    goals: mergeList('goals', cloudData.goals, localState.goals || []),
    moods: mergedMoods,
  };
}
