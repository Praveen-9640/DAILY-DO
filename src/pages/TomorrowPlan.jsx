import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, CalendarClock, Trash2, Edit3, ArrowRightCircle, ListChecks, X } from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { TASK_CATEGORIES } from '../data/catalog';
import { getTodayKey, getTomorrowKey, formatShortDate } from '../utils/dateUtils';
import TaskCheckbox from '../components/TaskCheckbox';

export default function TomorrowPlan() {
  const {
    state,
    addTomorrowTask,
    updateTomorrowTask,
    toggleTomorrowTask,
    deleteTomorrowTask,
    moveIncompleteTodayToTomorrow,
  } = useUniverse();

  const today = getTodayKey();
  const tomorrow = getTomorrowKey();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('General');
  const [checklistInput, setChecklistInput] = useState('');
  const [checklist, setChecklist] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const incompleteTodayCount = state.normalTasks.filter((t) => !t.completed && (!t.dueDate || t.dueDate <= today)).length;

  const handleAddChecklistDraft = () => {
    if (!checklistInput.trim()) return;
    setChecklist((prev) => [...prev, { id: `chk-${Date.now()}`, text: checklistInput.trim(), done: false }]);
    setChecklistInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingId) {
      updateTomorrowTask(editingId, {
        title: title.trim(),
        description: description.trim(),
        priority,
        category,
        checklist,
      });
      setEditingId(null);
    } else {
      addTomorrowTask({ title, description, priority, category, checklist });
    }
    setTitle('');
    setDescription('');
    setPriority('Medium');
    setCategory('General');
    setChecklist([]);
  };

  const startEdit = (task) => {
    setEditingId(task.id);
    setTitle(task.title);
    setDescription(task.description || '');
    setPriority(task.priority || 'Medium');
    setCategory(task.category || 'General');
    setChecklist(task.checklist || []);
  };

  const toggleSubItem = (taskId, subId) => {
    const task = state.tomorrowTasks.find((t) => t.id === taskId);
    if (!task) return;
    updateTomorrowTask(taskId, {
      checklist: (task.checklist || []).map((c) => (c.id === subId ? { ...c, done: !c.done } : c)),
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="glass-card" style={{ padding: '18px 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <h1 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            <CalendarClock size={24} color="var(--accent-secondary)" /> Tomorrow&apos;s Plan
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Preparing for {formatShortDate(tomorrow)} · Tasks here automatically roll into Today when midnight passes.
          </p>
        </div>

        {incompleteTodayCount > 0 && (
          <button type="button" className="btn-secondary" onClick={moveIncompleteTodayToTomorrow}>
            <ArrowRightCircle size={16} color="var(--accent-primary)" />
            Import {incompleteTodayCount} Incomplete from Today
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 22, alignItems: 'start' }}>
        {/* Planner Form */}
        <form onSubmit={handleSubmit} className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
            {editingId ? 'Edit Tomorrow Task' : 'Plan a Task for Tomorrow'}
          </h2>
          <input
            type="text"
            className="input-field"
            placeholder="What needs to happen tomorrow?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <textarea
            className="input-field"
            rows={2}
            placeholder="Notes or context..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <select className="input-field" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
            <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Checklist builder */}
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600, marginBottom: 8 }}>
              <ListChecks size={15} /> Sub-Checklist (optional)
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                className="input-field"
                placeholder="Add checklist step..."
                value={checklistInput}
                onChange={(e) => setChecklistInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddChecklistDraft();
                  }
                }}
              />
              <button type="button" className="btn-secondary" onClick={handleAddChecklistDraft}>
                Add
              </button>
            </div>
            {checklist.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 10px',
                      borderRadius: 8,
                      background: 'var(--bg-surface-elevated)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <span>{item.text}</span>
                    <button
                      type="button"
                      onClick={() => setChecklist((prev) => prev.filter((c) => c.id !== item.id))}
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setEditingId(null);
                  setTitle('');
                  setDescription('');
                  setChecklist([]);
                }}
              >
                Cancel
              </button>
            )}
            <button type="submit" className="btn-primary">
              <Plus size={16} /> {editingId ? 'Save Changes' : 'Add to Tomorrow'}
            </button>
          </div>
        </form>

        {/* Tomorrow List */}
        <section className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
            Scheduled ({state.tomorrowTasks.length})
          </h2>

          <AnimatePresence>
            {state.tomorrowTasks.map((task) => (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                style={{
                  padding: '13px 14px',
                  borderRadius: 14,
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ paddingTop: 2 }}>
                    <TaskCheckbox checked={task.completed} onChange={() => toggleTomorrowTask(task.id)} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 600, textDecoration: task.completed ? 'line-through' : 'none', opacity: task.completed ? 0.55 : 1 }}>
                        {task.title}
                      </span>
                      <span className={`badge badge-${(task.priority || 'Medium').toLowerCase()}`}>{task.priority}</span>
                    </div>
                    {task.description && (
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 3 }}>{task.description}</p>
                    )}
                  </div>
                  <button type="button" className="btn-ghost" style={{ padding: 5 }} onClick={() => startEdit(task)}>
                    <Edit3 size={14} />
                  </button>
                  <button type="button" className="btn-ghost" style={{ padding: 5, color: 'var(--danger)' }} onClick={() => deleteTomorrowTask(task.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>

                {task.checklist && task.checklist.length > 0 && (
                  <div style={{ paddingLeft: 32, display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {task.checklist.map((sub) => (
                      <label
                        key={sub.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: '0.82rem',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                        }}
                      >
                        <input type="checkbox" checked={sub.done} onChange={() => toggleSubItem(task.id, sub.id)} />
                        <span style={{ textDecoration: sub.done ? 'line-through' : 'none', opacity: sub.done ? 0.6 : 1 }}>
                          {sub.text}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {state.tomorrowTasks.length === 0 && (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              No tasks planned for tomorrow yet. Start mapping out your next day!
            </p>
          )}
        </section>
      </div>
    </motion.div>
  );
}
