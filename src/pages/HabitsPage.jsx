import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Flame, Trash2, Check } from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { calculateStreak, getLastNDaysKeys, getTodayKey } from '../utils/dateUtils';

const HABIT_ICONS = ['🎧', '🌙', '💧', '🏃', '📖', '💻', '🧘', '🥗', '✍️', '📵'];
const HABIT_COLORS = ['#8b5cf6', '#22d3ee', '#34d399', '#f472b6', '#fbbf24', '#f97316'];

export default function HabitsPage() {
  const { state, addHabit, toggleHabitDate, deleteHabit } = useUniverse();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('✨');
  const [color, setColor] = useState('#8b5cf6');

  const today = getTodayKey();
  const weekKeys = getLastNDaysKeys(7);
  const monthKeys = getLastNDaysKeys(30);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    addHabit({ name, icon, color });
    setName('');
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="glass-card" style={{ padding: '18px 20px' }}>
        <h1 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Flame size={24} color="#fb923c" /> Daily Habits
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Build streaks and track your weekly &amp; 30-day consistency.
        </p>
      </div>

      {/* Add Habit Form */}
      <form onSubmit={handleCreate} className="glass-card" style={{ padding: 20, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <input
          type="text"
          className="input-field"
          placeholder="New habit name (e.g., Meditate 10 mins)..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ flex: '1 1 220px' }}
          required
        />
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {HABIT_ICONS.map((ic) => (
            <button
              key={ic}
              type="button"
              onClick={() => setIcon(ic)}
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                background: icon === ic ? 'var(--accent-soft)' : 'var(--bg-surface-elevated)',
                border: `1px solid ${icon === ic ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
              }}
            >
              {ic}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {HABIT_COLORS.map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setColor(col)}
              aria-label={`Select habit color ${col}`}
              style={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                background: col,
                border: color === col ? '2px solid #fff' : '2px solid transparent',
              }}
            />
          ))}
        </div>
        <button type="submit" className="btn-primary">
          <Plus size={16} /> Add Habit
        </button>
      </form>

      {/* Habits List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {state.habits.map((habit) => {
          const streak = calculateStreak(habit.completedDates);
          const monthDone = monthKeys.filter((k) => habit.completedDates.includes(k)).length;
          const monthPct = Math.round((monthDone / 30) * 100);
          const doneToday = habit.completedDates.includes(today);

          return (
            <div
              key={habit.id}
              className="glass-card"
              style={{
                padding: 20,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 18,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 220 }}>
                <button
                  type="button"
                  onClick={() => toggleHabitDate(habit.id, today)}
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 14,
                    background: doneToday ? habit.color : 'var(--bg-surface-elevated)',
                    border: `2px solid ${habit.color}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.35rem',
                  }}
                  title="Toggle today"
                >
                  {doneToday ? <Check size={22} color="#fff" /> : habit.icon}
                </button>
                <div>
                  <div className="font-display" style={{ fontWeight: 700, fontSize: '1.08rem' }}>{habit.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', gap: 12, marginTop: 2 }}>
                    <span>🔥 {streak} day streak</span>
                    <span>30d: {monthPct}% ({monthDone}/30)</span>
                  </div>
                </div>
              </div>

              {/* 7-day grid */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {weekKeys.map((key) => {
                  const completed = habit.completedDates.includes(key);
                  const dayLabel = new Date(`${key}T12:00:00`).toLocaleDateString('en-US', { weekday: 'narrow' });
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleHabitDate(habit.id, key)}
                      title={key}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{dayLabel}</span>
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 8,
                          background: completed ? habit.color : 'var(--bg-surface-elevated)',
                          border: `1px solid ${completed ? habit.color : 'var(--border-subtle)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff',
                        }}
                      >
                        {completed && <Check size={14} />}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => deleteHabit(habit.id)}
                  style={{ color: 'var(--danger)', marginLeft: 8 }}
                  title="Delete habit"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
