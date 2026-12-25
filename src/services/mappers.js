// Bidirectional mappers between DAILYDO React state (camelCase) and Supabase Postgres (snake_case)

export function toDbProfile(state, userId) {
  return {
    id: userId,
    user_name: state.userName || 'Traveler',
    theme: state.theme || 'midnight-anime',
    has_onboarded: Boolean(state.hasOnboarded),
    last_active_date: state.lastActiveDate || null,
    updated_at: new Date().toISOString(),
  };
}

export function fromDbProfile(row) {
  if (!row) return null;
  return {
    userName: row.user_name || 'Traveler',
    theme: row.theme || 'midnight-anime',
    hasOnboarded: Boolean(row.has_onboarded),
    lastActiveDate: row.last_active_date || null,
  };
}

export function toDbNotebook(nb, userId) {
  return {
    id: nb.id,
    user_id: userId,
    name: nb.name || 'My Diary',
    description: nb.description || '',
    cover_id: nb.coverId || 'starry-rooftop',
    accent_color: nb.accentColor || '#8b5cf6',
    created_at: nb.createdAt || new Date().toISOString(),
    updated_at: nb.updatedAt || new Date().toISOString(),
  };
}

export function fromDbNotebook(row) {
  return {
    id: row.id,
    name: row.name || 'My Diary',
    description: row.description || '',
    coverId: row.cover_id || 'starry-rooftop',
    accentColor: row.accent_color || '#8b5cf6',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toDbEntry(entry, userId) {
  return {
    id: entry.id,
    user_id: userId,
    notebook_id: entry.notebookId,
    title: entry.title || '',
    content: entry.content || '',
    date_key: entry.dateKey,
    paper_style: entry.paperStyle || 'lined',
    font_style: entry.fontStyle || 'serif',
    decorations: Array.isArray(entry.decorations) ? entry.decorations : [],
    created_at: entry.createdAt || new Date().toISOString(),
    updated_at: entry.updatedAt || new Date().toISOString(),
  };
}

export function fromDbEntry(row) {
  return {
    id: row.id,
    notebookId: row.notebook_id,
    title: row.title || '',
    content: row.content || '',
    dateKey: row.date_key,
    paperStyle: row.paper_style || 'lined',
    fontStyle: row.font_style || 'serif',
    decorations: Array.isArray(row.decorations) ? row.decorations : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toDbTask(task, kind, userId) {
  return {
    id: task.id,
    user_id: userId,
    kind,
    title: task.title || '',
    description: task.description || '',
    priority: task.priority || 'Medium',
    category: task.category || 'General',
    due_date: task.dueDate || null,
    target_date: task.targetDate || null,
    completed: Boolean(task.completed),
    completed_at: task.completedAt || null,
    completed_dates: Array.isArray(task.completedDates) ? task.completedDates : [],
    checklist: Array.isArray(task.checklist) ? task.checklist : [],
    created_at: task.createdAt || new Date().toISOString(),
    updated_at: task.updatedAt || new Date().toISOString(),
  };
}

export function fromDbTask(row) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title || '',
    description: row.description || '',
    priority: row.priority || 'Medium',
    category: row.category || 'General',
    dueDate: row.due_date || '',
    targetDate: row.target_date || '',
    completed: Boolean(row.completed),
    completedAt: row.completed_at || null,
    completedDates: Array.isArray(row.completed_dates) ? row.completed_dates : [],
    checklist: Array.isArray(row.checklist) ? row.checklist : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toDbHabit(habit, userId) {
  return {
    id: habit.id,
    user_id: userId,
    name: habit.name || '',
    icon: habit.icon || '✨',
    color: habit.color || '#8b5cf6',
    completed_dates: Array.isArray(habit.completedDates) ? habit.completedDates : [],
    created_at: habit.createdAt || new Date().toISOString(),
    updated_at: habit.updatedAt || new Date().toISOString(),
  };
}

export function fromDbHabit(row) {
  return {
    id: row.id,
    name: row.name || '',
    icon: row.icon || '✨',
    color: row.color || '#8b5cf6',
    completedDates: Array.isArray(row.completed_dates) ? row.completed_dates : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toDbMood(dateKey, rec, userId) {
  return {
    user_id: userId,
    date_key: dateKey,
    mood: rec.mood,
    note: rec.note || '',
    updated_at: rec.updatedAt || new Date().toISOString(),
  };
}

export function fromDbMood(row) {
  return {
    dateKey: row.date_key,
    mood: row.mood,
    note: row.note || '',
    updatedAt: row.updated_at,
  };
}

export function toDbGoal(goal, userId) {
  return {
    id: goal.id,
    user_id: userId,
    title: goal.title || '',
    description: goal.description || '',
    target_date: goal.targetDate || null,
    progress: Number(goal.progress) || 0,
    category: goal.category || 'Personal',
    created_at: goal.createdAt || new Date().toISOString(),
    updated_at: goal.updatedAt || new Date().toISOString(),
  };
}

export function fromDbGoal(row) {
  return {
    id: row.id,
    title: row.title || '',
    description: row.description || '',
    targetDate: row.target_date || '',
    progress: Number(row.progress) || 0,
    category: row.category || 'Personal',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
