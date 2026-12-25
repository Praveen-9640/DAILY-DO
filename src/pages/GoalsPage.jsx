import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Target, Trash2, Calendar } from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { TASK_CATEGORIES } from '../data/catalog';
import { formatShortDate } from '../utils/dateUtils';

export default function GoalsPage() {
  const { state, addGoal, updateGoal, deleteGoal } = useUniverse();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [category, setCategory] = useState('Personal');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({ title, description, targetDate, category, progress: 0 });
    setTitle('');
    setDescription('');
    setTargetDate('');
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="glass-card" style={{ padding: '18px 20px' }}>
        <h1 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Target size={24} color="var(--accent-primary)" /> Goals &amp; Dreams
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Define your bigger arcs, set target dates, and track your progress.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-card" style={{ padding: 22, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, alignItems: 'end' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 5 }}>Goal Title</label>
          <input className="input-field" placeholder="e.g., Launch my portfolio site" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 5 }}>Description</label>
          <input className="input-field" placeholder="Why this matters..." value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 5 }}>Target Date</label>
          <input type="date" className="input-field" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 5 }}>Category</label>
          <select className="input-field" value={category} onChange={(e) => setCategory(e.target.value)}>
            {TASK_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn-primary">
          <Plus size={16} /> Add Goal
        </button>
      </form>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 18 }}>
        {state.goals.map((goal) => (
          <div key={goal.id} className="glass-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <span className="badge" style={{ background: 'var(--accent-soft)', color: 'var(--accent-secondary)', marginBottom: 6 }}>
                  {goal.category}
                </span>
                <h3 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700 }}>{goal.title}</h3>
              </div>
              <button type="button" className="btn-ghost" style={{ color: 'var(--danger)', padding: 5 }} onClick={() => deleteGoal(goal.id)}>
                <Trash2 size={15} />
              </button>
            </div>

            {goal.description && <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{goal.description}</p>}

            {goal.targetDate && (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={13} /> Target: {formatShortDate(goal.targetDate)}
              </div>
            )}

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: 6 }}>
                <span>Progress</span>
                <span style={{ color: 'var(--accent-secondary)' }}>{goal.progress}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={goal.progress}
                onChange={(e) => updateGoal(goal.id, { progress: Number(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
              />
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
