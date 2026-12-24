import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Plus,
  BookOpen,
  ArrowRight,
  Sparkles,
  Flame,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import {
  getGreeting,
  formatReadableDate,
  getTodayKey,
  getTomorrowKey,
  getMonthDays,
  calculateStreak,
  formatShortDate,
} from '../utils/dateUtils';
import { MOODS, MOTIVATIONAL_QUOTES, NOTEBOOK_COVERS } from '../data/catalog';
import CircularProgress from '../components/CircularProgress';
import TaskCheckbox from '../components/TaskCheckbox';
import ConfettiBurst from '../components/ConfettiBurst';
import { DashboardSkyAccent, EmptyStateIllustration } from '../components/AnimeIllustrations';

export default function Dashboard() {
  const {
    state,
    todayStats,
    toggleDailyTask,
    toggleNormalTask,
    addNormalTask,
    toggleHabitDate,
    setMoodForDate,
  } = useUniverse();
  const navigate = useNavigate();

  const today = getTodayKey();
  const tomorrow = getTomorrowKey();
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState('Medium');
  const [showConfetti, setShowConfetti] = useState(false);

  const [now] = useState(() => new Date());
  const monthDays = useMemo(() => getMonthDays(now.getFullYear(), now.getMonth()), [now]);
  const monthName = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const quote = useMemo(() => {
    const dayIndex = now.getDate() % MOTIVATIONAL_QUOTES.length;
    return MOTIVATIONAL_QUOTES[dayIndex];
  }, [now]);

  const todayMood = state.moods[today];
  const todayNormalTasks = state.normalTasks.filter((t) => !t.dueDate || t.dueDate <= today);
  const recentEntries = state.entries.slice(0, 3);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    addNormalTask({ title: quickTitle, priority: quickPriority, dueDate: today });
    setQuickTitle('');
  };

  const handleCheckWithCelebration = (fn) => {
    const wasAllDone = todayStats.allDone;
    fn();
    if (!wasAllDone && todayStats.done + 1 === todayStats.total) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 2100);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 22 }}
    >
      <ConfettiBurst active={showConfetti} />

      {/* Hero Greeting + Circular Progress */}
      <div
        className="glass-card"
        style={{
          padding: '26px 28px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <DashboardSkyAccent />
        <div style={{ maxWidth: 560, position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: '0.84rem', color: 'var(--accent-secondary)', fontWeight: 600, marginBottom: 6 }}>
            {formatReadableDate(now)}
          </div>
          <h1 className="font-display" style={{ fontSize: 'clamp(1.65rem, 3vw, 2.25rem)', fontWeight: 800, marginBottom: 8 }}>
            {getGreeting()}, {state.userName} ✨
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem', marginBottom: 18 }}>
            {todayStats.total === 0
              ? 'Your canvas is fresh today. Add a task or open a diary page.'
              : todayStats.allDone
              ? 'Incredible! You completed 100% of your planned tasks today!'
              : `Your day is ${todayStats.percentage}% complete! (${todayStats.done} of ${todayStats.total} tasks done)`}
          </p>

          {/* Quick-Add Task Bar */}
          <form onSubmit={handleQuickAdd} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="input-field"
              placeholder="Quick-add a task for today..."
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              style={{ flex: '1 1 220px' }}
            />
            <select
              className="input-field"
              value={quickPriority}
              onChange={(e) => setQuickPriority(e.target.value)}
              style={{ width: 120 }}
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <button type="submit" className="btn-primary">
              <Plus size={17} /> Quick Add
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, position: 'relative', zIndex: 1 }}>
          <CircularProgress percentage={todayStats.percentage} size={132} strokeWidth={10} />
          <div
            style={{
              display: 'flex',
              gap: 10,
              fontSize: '0.74rem',
              color: 'var(--text-secondary)',
              background: 'var(--bg-surface-elevated)',
              padding: '4px 10px',
              borderRadius: 999,
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span>Daily {todayStats.dailyDone}/{todayStats.dailyTotal}</span>
            <span>·</span>
            <span>Tasks {todayStats.normalDone}/{todayStats.normalTotal}</span>
          </div>
        </div>
      </div>

      {/* Main Responsive Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: 20,
        }}
      >
        {/* Today's Tasks Preview */}
        <section className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={18} color="var(--accent-primary)" /> Today&apos;s Tasks
            </h2>
            <Link to="/today" className="btn-ghost" style={{ fontSize: '0.82rem' }}>
              Open Planner <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {state.dailyTasks.slice(0, 3).map((task) => {
              const done = task.completedDates.includes(today);
              return (
                <div
                  key={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '9px 12px',
                    borderRadius: 12,
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <TaskCheckbox checked={done} onChange={() => handleCheckWithCelebration(() => toggleDailyTask(task.id, today))} />
                  <span style={{ flex: 1, fontSize: '0.9rem', textDecoration: done ? 'line-through' : 'none', opacity: done ? 0.55 : 1 }}>
                    {task.title}
                  </span>
                  <span className="badge" style={{ background: 'var(--accent-soft)', color: 'var(--accent-secondary)' }}>
                    Daily
                  </span>
                </div>
              );
            })}

            {todayNormalTasks.slice(0, 4).map((task) => (
              <div
                key={task.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <TaskCheckbox checked={task.completed} onChange={() => handleCheckWithCelebration(() => toggleNormalTask(task.id))} />
                <span style={{ flex: 1, fontSize: '0.9rem', textDecoration: task.completed ? 'line-through' : 'none', opacity: task.completed ? 0.55 : 1 }}>
                  {task.title}
                </span>
                <span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority}</span>
              </div>
            ))}

            {state.dailyTasks.length === 0 && todayNormalTasks.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No tasks for today yet.</p>
            )}

            {(state.dailyTasks.length > 3 || todayNormalTasks.length > 4) && (
              <Link
                to="/today"
                style={{
                  fontSize: '0.8rem',
                  color: 'var(--accent-secondary)',
                  fontWeight: 600,
                  textAlign: 'right',
                  marginTop: 2,
                }}
              >
                + {Math.max(0, state.dailyTasks.length - 3) + Math.max(0, todayNormalTasks.length - 4)} more in Today&apos;s Planner →
              </Link>
            )}
          </div>
        </section>

        {/* Tomorrow's Upcoming Tasks & Mood of the Day */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Mood of the Day */}
          <section className="glass-card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                Mood of the Day
              </h2>
              <Link to="/mood" className="btn-ghost" style={{ fontSize: '0.82rem' }}>
                Calendar <ArrowRight size={14} />
              </Link>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {MOODS.map((m) => {
                const selected = todayMood?.mood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMoodForDate(today, m.id, todayMood?.note || '')}
                    style={{
                      padding: '7px 11px',
                      borderRadius: 12,
                      background: selected ? m.bg : 'var(--bg-surface-elevated)',
                      border: `1.5px solid ${selected ? m.color : 'var(--border-subtle)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '0.82rem',
                      fontWeight: selected ? 700 : 500,
                    }}
                  >
                    <span>{m.emoji}</span>
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Tomorrow's Upcoming */}
          <section className="glass-card" style={{ padding: 22, flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={18} color="var(--accent-secondary)" /> Tomorrow&apos;s Plan
              </h2>
              <Link to="/tomorrow" className="btn-ghost" style={{ fontSize: '0.82rem' }}>
                Plan <ArrowRight size={14} />
              </Link>
            </div>
            {state.tomorrowTasks.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                Nothing scheduled for {formatShortDate(tomorrow)} yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {state.tomorrowTasks.slice(0, 3).map((t) => (
                  <div
                    key={t.id}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.88rem',
                    }}
                  >
                    <span>{t.title}</span>
                    <span className={`badge badge-${(t.priority || 'Medium').toLowerCase()}`}>{t.priority}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Daily Habits Preview */}
        <section className="glass-card" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Flame size={18} color="#fb923c" /> Daily Habits
            </h2>
            <Link to="/habits" className="btn-ghost" style={{ fontSize: '0.82rem' }}>
              All Habits <ArrowRight size={14} />
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {state.habits.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '14px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <EmptyStateIllustration variant="habits" size={76} />
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>No daily rituals yet</div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', maxWidth: 230 }}>
                  Start a small daily habit—even 5 quiet minutes counts.
                </p>
                <Link to="/habits" className="btn-primary" style={{ padding: '7px 14px', fontSize: '0.82rem' }}>
                  <Plus size={14} /> Add Habit
                </Link>
              </div>
            ) : (
              state.habits.slice(0, 4).map((h) => {
                const done = h.completedDates.includes(today);
                const streak = calculateStreak(h.completedDates);
                return (
                  <motion.div
                    key={h.id}
                    whileHover={{ x: 2 }}
                    onClick={() => toggleHabitDate(h.id, today)}
                    style={{
                      cursor: 'pointer',
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: done ? 'var(--accent-soft)' : 'var(--bg-surface-elevated)',
                      border: `1px solid ${done ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'background 0.2s ease, border-color 0.2s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '1.15rem' }}>{h.icon}</span>
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{h.name}</span>
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      🔥 {streak}d
                    </span>
                  </motion.div>
                );
              })
            )}
          </div>
        </section>

        {/* Recent Diary Entries */}
        <section className="glass-card" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={18} color="var(--accent-primary)" /> Recent Diary Pages
            </h2>
            <Link to="/diaries" className="btn-ghost" style={{ fontSize: '0.82rem' }}>
              Notebooks <ArrowRight size={14} />
            </Link>
          </div>
          {recentEntries.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No diary entries yet. Open a notebook to begin writing.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentEntries.map((entry) => {
                const nb = state.notebooks.find((n) => n.id === entry.notebookId);
                const cover = NOTEBOOK_COVERS.find((c) => c.id === nb?.coverId) || NOTEBOOK_COVERS[0];
                const plainText = entry.content.replace(/<[^>]+>/g, ' ').trim();
                const decCount = (entry.decorations || []).length;
                return (
                  <motion.div
                    key={entry.id}
                    whileHover={{ y: -2 }}
                    onClick={() => navigate(`/diaries/${entry.notebookId}?entry=${entry.id}`)}
                    style={{
                      cursor: 'pointer',
                      padding: '12px 14px',
                      borderRadius: 14,
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      borderLeft: `4px solid ${nb?.accentColor || cover.accent}`,
                      display: 'flex',
                      gap: 12,
                      alignItems: 'center',
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 46,
                        borderRadius: 6,
                        background: cover.gradient,
                        borderLeft: `3px solid ${nb?.accentColor || cover.accent}`,
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.73rem', color: 'var(--text-muted)', marginBottom: 2 }}>
                        <span>{nb?.name || 'Diary'}</span>
                        <span>{formatShortDate(entry.dateKey)}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {entry.title || 'Untitled Page'}
                        </div>
                        {decCount > 0 && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--accent-secondary)', fontWeight: 600, flexShrink: 0 }}>
                            ✨ {decCount}
                          </span>
                        )}
                      </div>
                      {plainText && (
                        <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 }}>
                          {plainText}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        {/* Calendar Widget + Motivational Quote */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="glass-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <CalendarIcon size={17} color="var(--accent-secondary)" />
              <h2 className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700 }}>{monthName}</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 6 }}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <div key={i}>{d}</div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, textAlign: 'center' }}>
              {monthDays.map((cell, idx) => {
                if (!cell) return <div key={idx} />;
                const isToday = cell.key === today;
                const hasMood = Boolean(state.moods[cell.key]);
                return (
                  <div
                    key={cell.key}
                    style={{
                      padding: '5px 0',
                      borderRadius: 8,
                      fontSize: '0.78rem',
                      fontWeight: isToday ? 700 : 500,
                      background: isToday ? 'var(--accent-gradient)' : hasMood ? 'var(--accent-soft)' : 'transparent',
                      color: isToday ? '#fff' : 'var(--text-secondary)',
                    }}
                  >
                    {cell.day}
                  </div>
                );
              })}
            </div>
          </section>

          <section
            className="glass-card"
            style={{
              padding: 20,
              background: 'var(--accent-soft)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-secondary)', marginBottom: 6 }}>
              <Sparkles size={14} /> DAILY INSPIRATION
            </div>
            <p className="font-serif-diary" style={{ fontSize: '0.96rem', fontStyle: 'italic', marginBottom: 6 }}>
              &ldquo;{quote.text}&rdquo;
            </p>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textAlign: 'right' }}>— {quote.author}</div>
          </section>
        </div>
      </div>
    </motion.div>
  );
}
