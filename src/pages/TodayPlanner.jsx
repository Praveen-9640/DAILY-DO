import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Repeat,
  CheckSquare,
  Trash2,
  Edit3,
  ArrowRightCircle,
  Search,
  Sparkles,
  Calendar,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { TASK_CATEGORIES } from '../data/catalog';
import { getTodayKey, formatShortDate } from '../utils/dateUtils';
import TaskCheckbox from '../components/TaskCheckbox';
import ConfettiBurst from '../components/ConfettiBurst';
import { EmptyStateIllustration } from '../components/AnimeIllustrations';

const PRIORITY_COLORS = {
  High: '#f87171',
  Medium: '#fbbf24',
  Low: '#34d399',
};

export default function TodayPlanner() {
  const {
    state,
    todayStats,
    addDailyTask,
    toggleDailyTask,
    updateDailyTask,
    deleteDailyTask,
    addNormalTask,
    toggleNormalTask,
    updateNormalTask,
    deleteNormalTask,
    moveIncompleteTodayToTomorrow,
    moveSingleNormalToTomorrow,
  } = useUniverse();

  const today = getTodayKey();
  const [showConfetti, setShowConfetti] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'completed' | 'overdue'
  const [showCompleted, setShowCompleted] = useState(false);

  // New Daily Task form
  const [dailyTitle, setDailyTitle] = useState('');
  const [dailyCategory, setDailyCategory] = useState('Health');

  // New/Edit Normal Task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('Medium');
  const [taskDue, setTaskDue] = useState(today);
  const [taskCategory, setTaskCategory] = useState('General');
  const [editingTaskId, setEditingTaskId] = useState(null);

  // Edit Daily Task inline
  const [editingDailyId, setEditingDailyId] = useState(null);
  const [editingDailyTitle, setEditingDailyTitle] = useState('');

  const triggerCelebrationIfDone = () => {
    if (!todayStats.allDone && todayStats.total > 0 && todayStats.done + 1 === todayStats.total) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2100);
    }
  };

  const handleAddDaily = (e) => {
    e.preventDefault();
    if (!dailyTitle.trim()) return;
    addDailyTask({ title: dailyTitle, category: dailyCategory });
    setDailyTitle('');
  };

  const handleSaveNormal = (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    if (editingTaskId) {
      updateNormalTask(editingTaskId, {
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        priority: taskPriority,
        dueDate: taskDue,
        category: taskCategory,
      });
      setEditingTaskId(null);
    } else {
      addNormalTask({
        title: taskTitle,
        description: taskDesc,
        priority: taskPriority,
        dueDate: taskDue,
        category: taskCategory,
      });
    }
    setTaskTitle('');
    setTaskDesc('');
    setTaskPriority('Medium');
    setTaskDue(today);
    setTaskCategory('General');
  };

  const startEditNormal = (task) => {
    setEditingTaskId(task.id);
    setTaskTitle(task.title);
    setTaskDesc(task.description || '');
    setTaskPriority(task.priority || 'Medium');
    setTaskDue(task.dueDate || today);
    setTaskCategory(task.category || 'General');
  };

  const filteredDaily = state.dailyTasks.filter((t) => {
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === 'All' || t.category === categoryFilter;
    const doneToday = t.completedDates.includes(today);
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'pending' && !doneToday) ||
      (statusFilter === 'completed' && doneToday) ||
      (statusFilter === 'overdue' && false);
    return matchSearch && matchCat && matchStatus;
  });

  const filteredNormal = state.normalTasks.filter((t) => {
    const matchSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.description || '').toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === 'All' || t.category === categoryFilter;
    const isOverdue = !t.completed && Boolean(t.dueDate && t.dueDate < today);
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'pending' && !t.completed) ||
      (statusFilter === 'completed' && t.completed) ||
      (statusFilter === 'overdue' && isOverdue);
    return matchSearch && matchCat && matchStatus;
  });

  const activeNormal = statusFilter === 'all' ? filteredNormal.filter((t) => !t.completed) : filteredNormal;
  const completedNormal = statusFilter === 'all' ? filteredNormal.filter((t) => t.completed) : [];

  const incompleteTodayCount = state.normalTasks.filter((t) => !t.completed && (!t.dueDate || t.dueDate <= today)).length;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <ConfettiBurst active={showConfetti} />

      {/* Header & Progress */}
      <div className="glass-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
              Today&apos;s Planner
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              {todayStats.done} of {todayStats.total} tasks completed ({todayStats.percentage}%)
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {incompleteTodayCount > 0 && (
              <button type="button" className="btn-secondary" onClick={moveIncompleteTodayToTomorrow}>
                <ArrowRightCircle size={16} color="var(--accent-secondary)" />
                Move {incompleteTodayCount} Incomplete to Tomorrow
              </button>
            )}
          </div>
        </div>

        {/* Visual Progress Bar */}
        <div style={{ height: 8, borderRadius: 999, background: 'var(--border-subtle)', overflow: 'hidden' }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${todayStats.percentage}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            style={{
              height: '100%',
              borderRadius: 999,
              background: 'var(--accent-gradient)',
              boxShadow: 'var(--accent-glow)',
            }}
          />
        </div>
      </div>

      {/* All Done Banner */}
      {todayStats.allDone && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card"
          style={{
            padding: '14px 20px',
            background: 'var(--accent-soft)',
            borderColor: 'var(--accent-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Sparkles size={20} color="var(--accent-secondary)" />
          <span style={{ fontWeight: 600 }}>All tasks for today are complete! Great job staying consistent.</span>
        </motion.div>
      )}

      {/* Search, Status & Category Filter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 340 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="input-field"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Pending' },
              { id: 'completed', label: 'Completed' },
              { id: 'overdue', label: 'Overdue' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  background: statusFilter === st.id ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  color: statusFilter === st.id ? 'var(--accent-secondary)' : 'var(--text-secondary)',
                  border: `1px solid ${statusFilter === st.id ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                }}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {['All', ...TASK_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                fontSize: '0.8rem',
                fontWeight: 600,
                background: categoryFilter === cat ? 'var(--accent-gradient)' : 'var(--bg-surface)',
                color: categoryFilter === cat ? '#fff' : 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Two Column Layout: Daily Recurring + Normal Tasks */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, alignItems: 'start' }}>
        {/* A. Daily Recurring Tasks */}
        <section className="glass-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <h2 className="font-display" style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Repeat size={18} color="var(--accent-secondary)" /> Daily Recurring Tasks
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Resets automatically every new day while keeping your completion history.
            </p>
          </div>

          <form onSubmit={handleAddDaily} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="input-field"
              placeholder="New daily task..."
              value={dailyTitle}
              onChange={(e) => setDailyTitle(e.target.value)}
              style={{ flex: '1 1 180px', minWidth: 0 }}
            />
            <select
              className="input-field"
              value={dailyCategory}
              onChange={(e) => setDailyCategory(e.target.value)}
              style={{ width: 115 }}
            >
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button type="submit" className="btn-primary" style={{ padding: '10px 14px' }}>
              <Plus size={16} />
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <AnimatePresence>
              {filteredDaily.map((task) => {
                const done = task.completedDates.includes(today);
                const isEditing = editingDailyId === task.id;
                return (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <TaskCheckbox
                      checked={done}
                      onChange={() => {
                        if (!done) triggerCelebrationIfDone();
                        toggleDailyTask(task.id, today);
                      }}
                    />

                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (editingDailyTitle.trim()) {
                            updateDailyTask(task.id, { title: editingDailyTitle.trim() });
                          }
                          setEditingDailyId(null);
                        }}
                        style={{ flex: 1, display: 'flex', gap: 6 }}
                      >
                        <input
                          className="input-field"
                          value={editingDailyTitle}
                          onChange={(e) => setEditingDailyTitle(e.target.value)}
                          autoFocus
                          style={{ padding: '5px 9px', fontSize: '0.88rem' }}
                        />
                        <button type="submit" className="btn-primary" style={{ padding: '5px 10px', fontSize: '0.78rem' }}>
                          Save
                        </button>
                      </form>
                    ) : (
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.92rem', fontWeight: 500, textDecoration: done ? 'line-through' : 'none', opacity: done ? 0.55 : 1 }}>
                          {task.title}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {task.category} · Completed {task.completedDates.length} time{task.completedDates.length === 1 ? '' : 's'}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ padding: 5 }}
                      onClick={() => {
                        setEditingDailyId(task.id);
                        setEditingDailyTitle(task.title);
                      }}
                      title="Edit"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ padding: 5, color: 'var(--danger)' }}
                      onClick={() => deleteDailyTask(task.id)}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {filteredDaily.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>No daily tasks match this filter.</p>
            )}
          </div>
        </section>

        {/* B. Normal One-Time Tasks */}
        <section className="glass-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <h2 className="font-display" style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckSquare size={18} color="var(--accent-primary)" /> Normal Tasks
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              One-time tasks with priorities, due dates, and notes.
            </p>
          </div>

          <form
            onSubmit={handleSaveNormal}
            style={{
              padding: 14,
              borderRadius: 14,
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <input
              type="text"
              className="input-field"
              placeholder={editingTaskId ? 'Edit task title...' : 'Add a new task...'}
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
            <input
              type="text"
              className="input-field"
              placeholder="Optional description or details..."
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <select className="input-field" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)} style={{ flex: '1 1 100px' }}>
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>
              <select className="input-field" value={taskCategory} onChange={(e) => setTaskCategory(e.target.value)} style={{ flex: '1 1 100px' }}>
                {TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="date"
                className="input-field"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                style={{ flex: '1 1 130px' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              {editingTaskId && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setEditingTaskId(null);
                    setTaskTitle('');
                    setTaskDesc('');
                  }}
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="btn-primary">
                <Plus size={16} /> {editingTaskId ? 'Update Task' : 'Add Task'}
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <AnimatePresence>
              {activeNormal.map((task) => {
                const isOverdue = !task.completed && Boolean(task.dueDate && task.dueDate < today);
                const priorityColor = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.Medium;
                return (
                <motion.div
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    borderLeft: `4px solid ${priorityColor}`,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 11,
                  }}
                >
                  <div style={{ paddingTop: 2 }}>
                    <TaskCheckbox
                      checked={task.completed}
                      onChange={() => {
                        if (!task.completed) triggerCelebrationIfDone();
                        toggleNormalTask(task.id);
                      }}
                    />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontWeight: 600,
                          fontSize: '0.94rem',
                          textDecoration: task.completed ? 'line-through' : 'none',
                          opacity: task.completed ? 0.55 : 1,
                        }}
                      >
                        {task.title}
                      </span>
                      <span className={`badge badge-${(task.priority || 'Medium').toLowerCase()}`}>{task.priority}</span>
                      {isOverdue && (
                        <span className="badge badge-high">Overdue</span>
                      )}
                    </div>
                    {task.description && (
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 3 }}>{task.description}</p>
                    )}
                    <div style={{ display: 'flex', gap: 10, fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 5 }}>
                      <span>{task.category}</span>
                      {task.dueDate && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={12} /> {formatShortDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 2 }}>
                    {!task.completed && (
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ padding: 5 }}
                        onClick={() => moveSingleNormalToTomorrow(task.id)}
                        title="Move to Tomorrow"
                      >
                        <ArrowRightCircle size={15} color="var(--accent-secondary)" />
                      </button>
                    )}
                    <button type="button" className="btn-ghost" style={{ padding: 5 }} onClick={() => startEditNormal(task)} title="Edit">
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ padding: 5, color: 'var(--danger)' }}
                      onClick={() => deleteNormalTask(task.id)}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </motion.div>
                );
              })}
            </AnimatePresence>

            {activeNormal.length === 0 && completedNormal.length === 0 && (
              <div style={{ textAlign: 'center', padding: '18px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <EmptyStateIllustration variant="tasks" size={72} />
                <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                  No tasks match this view. Add one above or switch filters!
                </p>
              </div>
            )}

            {/* Collapsible Completed Tasks */}
            {completedNormal.length > 0 && (
              <div style={{ marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setShowCompleted((s) => !s)}
                  className="btn-ghost"
                  style={{ width: '100%', justifyContent: 'space-between', padding: '8px 10px', fontSize: '0.82rem' }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {showCompleted ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    Completed ({completedNormal.length})
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {showCompleted ? 'Hide' : 'Show'}
                  </span>
                </button>

                <AnimatePresence>
                  {showCompleted && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8, overflow: 'hidden' }}
                    >
                      {completedNormal.map((task) => (
                        <div
                          key={task.id}
                          style={{
                            padding: '10px 14px',
                            borderRadius: 12,
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-subtle)',
                            borderLeft: `4px solid ${PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.Medium}`,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 11,
                            opacity: 0.72,
                          }}
                        >
                          <TaskCheckbox checked={task.completed} onChange={() => toggleNormalTask(task.id)} />
                          <span style={{ flex: 1, fontSize: '0.9rem', textDecoration: 'line-through' }}>{task.title}</span>
                          <button
                            type="button"
                            className="btn-ghost"
                            style={{ padding: 5, color: 'var(--danger)' }}
                            onClick={() => deleteNormalTask(task.id)}
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
