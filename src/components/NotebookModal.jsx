import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BookOpen } from 'lucide-react';
import { NOTEBOOK_COVERS, NOTEBOOK_SUGGESTIONS } from '../data/catalog';
import { NotebookCoverArtwork } from './AnimeIllustrations';

const ACCENT_COLORS = ['#8b5cf6', '#22d3ee', '#f472b6', '#34d399', '#fbbf24', '#f97316'];

export default function NotebookModal({ open, onClose, onSave, initialNotebook = null }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverId, setCoverId] = useState('starry-rooftop');
  const [accentColor, setAccentColor] = useState('#22d3ee');

  useEffect(() => {
    if (initialNotebook) {
      setName(initialNotebook.name || '');
      setDescription(initialNotebook.description || '');
      setCoverId(initialNotebook.coverId || 'starry-rooftop');
      setAccentColor(initialNotebook.accentColor || '#22d3ee');
    } else {
      setName('');
      setDescription('');
      setCoverId('starry-rooftop');
      setAccentColor('#22d3ee');
    }
  }, [initialNotebook, open]);

  const cover = NOTEBOOK_COVERS.find((c) => c.id === coverId) || NOTEBOOK_COVERS[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name, description, coverId, accentColor });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(4, 7, 16, 0.72)',
            backdropFilter: 'blur(8px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-card"
            style={{ maxWidth: 680, width: '100%', padding: 26, maxHeight: '92vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h3 className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <BookOpen size={20} color="var(--accent-primary)" />
                {initialNotebook ? 'Edit Notebook' : 'Create New Notebook'}
              </h3>
              <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close modal">
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 22 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 175,
                    height: 230,
                    borderRadius: '6px 14px 14px 6px',
                    background: cover.gradient,
                    borderLeft: `8px solid ${accentColor}`,
                    position: 'relative',
                    overflow: 'hidden',
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    boxShadow: '0 16px 32px rgba(0,0,0,0.45)',
                  }}
                >
                  <NotebookCoverArtwork motif={cover.motif} accent={accentColor} />
                  <div style={{ position: 'relative', zIndex: 2 }}>
                    <div className="font-display" style={{ color: '#fff', fontWeight: 700, fontSize: '1.05rem' }}>
                      {name || 'Notebook Title'}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {ACCENT_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setAccentColor(col)}
                      aria-label={`Select accent color ${col}`}
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        backgroundColor: col,
                        border: accentColor === col ? '2px solid #fff' : '2px solid transparent',
                      }}
                    />
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 5 }}>Name</label>
                  <input
                    className="input-field"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Anime Thoughts"
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 7 }}>
                    {NOTEBOOK_SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setName(s)}
                        style={{
                          fontSize: '0.72rem',
                          padding: '3px 8px',
                          borderRadius: 999,
                          background: 'var(--bg-surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 5 }}>Description</label>
                  <textarea
                    className="input-field"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Short description..."
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>Cover Style</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                    {NOTEBOOK_COVERS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCoverId(c.id);
                          setAccentColor(c.accent);
                        }}
                        style={{
                          padding: '7px 9px',
                          borderRadius: 8,
                          background: c.gradient,
                          color: '#fff',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          textAlign: 'left',
                          border: coverId === c.id ? '2px solid #fff' : '2px solid transparent',
                        }}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
                  <button type="button" className="btn-secondary" onClick={onClose}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    {initialNotebook ? 'Save Changes' : 'Create Notebook'}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
