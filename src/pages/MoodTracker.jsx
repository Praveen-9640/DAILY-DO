import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Smile, Save } from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { MOODS } from '../data/catalog';
import { getMonthDays, getTodayKey, formatShortDate } from '../utils/dateUtils';

export default function MoodTracker() {
  const { state, setMoodForDate } = useUniverse();
  const today = getTodayKey();
  const [selectedDate, setSelectedDate] = useState(today);

  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());

  const currentRecord = state.moods[selectedDate] || { mood: '', note: '' };
  const [selectedMood, setSelectedMood] = useState(currentRecord.mood);
  const [note, setNote] = useState(currentRecord.note);
  const [savedMsg, setSavedMsg] = useState(false);

  const monthDays = useMemo(() => getMonthDays(viewYear, viewMonth), [viewYear, viewMonth]);
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handleSelectDate = (key) => {
    setSelectedDate(key);
    const rec = state.moods[key] || { mood: '', note: '' };
    setSelectedMood(rec.mood);
    setNote(rec.note);
    setSavedMsg(false);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!selectedMood) return;
    setMoodForDate(selectedDate, selectedMood, note);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 1800);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="glass-card" style={{ padding: '18px 20px' }}>
        <h1 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Smile size={24} color="var(--accent-primary)" /> Mood Tracker
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Log how you feel each day and spot emotional patterns across the month.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 22, alignItems: 'start' }}>
        {/* Mood Logger */}
        <form onSubmit={handleSave} className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--accent-secondary)', fontWeight: 700 }}>SELECTED DATE</div>
            <h2 className="font-display" style={{ fontSize: '1.25rem', fontWeight: 700 }}>
              {selectedDate === today ? 'Today' : formatShortDate(selectedDate)}
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10 }}>
            {MOODS.map((m) => {
              const active = selectedMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMood(m.id)}
                  style={{
                    padding: '12px 10px',
                    borderRadius: 14,
                    background: active ? m.bg : 'var(--bg-surface-elevated)',
                    border: `1.5px solid ${active ? m.color : 'var(--border-subtle)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  <span style={{ fontSize: '1.6rem' }}>{m.emoji}</span>
                  <span style={{ fontSize: '0.85rem' }}>{m.label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
              Optional Note
            </label>
            <textarea
              className="input-field"
              rows={3}
              placeholder="What made you feel this way today?"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--success)', fontWeight: 600 }}>
              {savedMsg ? 'Mood saved!' : ''}
            </span>
            <button type="submit" className="btn-primary" disabled={!selectedMood}>
              <Save size={16} /> Save Mood
            </button>
          </div>
        </form>

        {/* Mood Calendar */}
        <section className="glass-card" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <button type="button" className="btn-ghost" onClick={prevMonth} aria-label="Previous month">
              <ChevronLeft size={18} />
            </button>
            <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700 }}>{monthLabel}</h2>
            <button type="button" className="btn-ghost" onClick={nextMonth} aria-label="Next month">
              <ChevronRight size={18} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8 }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {monthDays.map((cell, idx) => {
              if (!cell) return <div key={idx} />;
              const rec = state.moods[cell.key];
              const moodObj = rec ? MOODS.find((m) => m.id === rec.mood) : null;
              const isSelected = cell.key === selectedDate;
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => handleSelectDate(cell.key)}
                  style={{
                    minHeight: 54,
                    borderRadius: 12,
                    background: moodObj ? moodObj.bg : 'var(--bg-surface-elevated)',
                    border: `1.5px solid ${isSelected ? 'var(--accent-primary)' : moodObj ? moodObj.color : 'var(--border-subtle)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 2,
                    padding: 4,
                  }}
                >
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{cell.day}</span>
                  <span style={{ fontSize: '1.05rem', lineHeight: 1 }}>{moodObj ? moodObj.emoji : '·'}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
