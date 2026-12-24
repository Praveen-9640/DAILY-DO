import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, BookOpen, ArrowRight, Palette, Check } from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { NOTEBOOK_COVERS, NOTEBOOK_SUGGESTIONS, THEMES } from '../data/catalog';
import { NotebookCoverArtwork } from './AnimeIllustrations';

const ACCENT_COLORS = ['#8b5cf6', '#22d3ee', '#f472b6', '#34d399', '#fbbf24', '#f97316'];

export default function WelcomeExperience() {
  const { state, setTheme, setUserName, createNotebook, createEntry, completeOnboarding } = useUniverse();
  const [stage, setStage] = useState('hero'); // 'hero' | 'create' | 'opening'
  const [nameInput, setNameInput] = useState(state.userName === 'Traveler' ? '' : state.userName);
  const [diaryName, setDiaryName] = useState('My Personal Diary');
  const [description, setDescription] = useState('A quiet place for my daily thoughts, plans, and memories.');
  const [coverId, setCoverId] = useState('starry-rooftop');
  const [accentColor, setAccentColor] = useState('#22d3ee');
  const [createdCover, setCreatedCover] = useState(NOTEBOOK_COVERS[0]);

  const selectedCover = NOTEBOOK_COVERS.find((c) => c.id === coverId) || NOTEBOOK_COVERS[0];

  const handleCreate = (e) => {
    e.preventDefault();
    if (nameInput.trim()) {
      setUserName(nameInput.trim());
    }
    const nb = createNotebook({
      name: diaryName || 'My Personal Diary',
      description,
      coverId,
      accentColor,
      theme: state.theme,
    });
    createEntry(nb.id, {
      title: 'Day One – Opening My Universe',
      content: `<p>Welcome to <strong>${nb.name}</strong>. Every day is a new page—let's make today count.</p>`,
    });
    setCreatedCover(selectedCover);
    setStage('opening');
    setTimeout(() => {
      completeOnboarding();
    }, 1850);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <AnimatePresence mode="wait">
        {stage === 'hero' && (
          <motion.div
            key="hero"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ duration: 0.5 }}
            className="glass-card"
            style={{
              maxWidth: 640,
              width: '100%',
              padding: '48px 36px',
              textAlign: 'center',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <motion.div
              animate={{ rotate: [0, 6, -6, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              style={{
                width: 74,
                height: 74,
                margin: '0 auto 24px',
                borderRadius: 22,
                background: 'var(--accent-gradient)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--accent-glow)',
              }}
            >
              <Sparkles size={34} color="#fff" />
            </motion.div>

            <span
              className="badge"
              style={{
                background: 'var(--accent-soft)',
                color: 'var(--accent-secondary)',
                border: '1px solid var(--border-strong)',
                marginBottom: 16,
              }}
            >
              DAILYDO · YOUR PERSONAL UNIVERSE
            </span>

            <h1
              className="font-display"
              style={{
                fontSize: 'clamp(2rem, 4.5vw, 2.85rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                marginBottom: 14,
              }}
            >
              Welcome to your little universe.
            </h1>

            <p
              style={{
                fontSize: '1.08rem',
                color: 'var(--text-secondary)',
                maxWidth: 460,
                margin: '0 auto 30px',
              }}
            >
              Every day is a new page. Make yours count.
            </p>

            <div style={{ maxWidth: 320, margin: '0 auto 24px' }}>
              <input
                type="text"
                className="input-field"
                placeholder="What should we call you? (optional)"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                style={{ textAlign: 'center' }}
              />
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={() => setStage('create')}
              style={{ padding: '14px 28px', fontSize: '1rem', borderRadius: 14 }}
            >
              <BookOpen size={19} />
              Create Your First Diary
              <ArrowRight size={18} />
            </button>
          </motion.div>
        )}

        {stage === 'create' && (
          <motion.div
            key="create"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.4 }}
            className="glass-card"
            style={{
              maxWidth: 920,
              width: '100%',
              padding: '32px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 className="font-display" style={{ fontSize: '1.65rem', fontWeight: 700 }}>
                  Craft Your First Notebook
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  Pick a cover, choose your atmosphere, and name your space.
                </p>
              </div>
              <button type="button" className="btn-ghost" onClick={() => setStage('hero')}>
                Back
              </button>
            </div>

            <form
              onSubmit={handleCreate}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: 28,
                alignItems: 'start',
              }}
            >
              {/* Left: Live Notebook Preview */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                <motion.div
                  layout
                  style={{
                    width: 220,
                    height: 290,
                    borderRadius: '6px 18px 18px 6px',
                    background: selectedCover.gradient,
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow: '0 22px 45px -12px rgba(0,0,0,0.6)',
                    borderLeft: `10px solid ${accentColor}`,
                    padding: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <NotebookCoverArtwork motif={selectedCover.motif} accent={accentColor} />
                  <div style={{ position: 'relative', zIndex: 2 }}>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.12em',
                        color: 'rgba(255,255,255,0.75)',
                      }}
                    >
                      DAILYDO EDITION
                    </span>
                  </div>
                  <div style={{ position: 'relative', zIndex: 2 }}>
                    <h3
                      className="font-display"
                      style={{
                        color: '#fff',
                        fontSize: '1.28rem',
                        fontWeight: 700,
                        textShadow: '0 2px 10px rgba(0,0,0,0.6)',
                        marginBottom: 4,
                      }}
                    >
                      {diaryName || 'Untitled Notebook'}
                    </h3>
                    <p
                      style={{
                        color: 'rgba(255,255,255,0.8)',
                        fontSize: '0.78rem',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {description || 'Your personal stories & notes'}
                    </p>
                  </div>
                </motion.div>

                {/* Accent Color Dots */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Spine Accent:</span>
                  {ACCENT_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setAccentColor(col)}
                      aria-label={`Select accent ${col}`}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        backgroundColor: col,
                        border: accentColor === col ? '2px solid #fff' : '2px solid transparent',
                        boxShadow: accentColor === col ? `0 0 12px ${col}` : 'none',
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Right: Form Controls */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>
                    Diary / Notebook Name
                  </label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    value={diaryName}
                    onChange={(e) => setDiaryName(e.target.value)}
                    placeholder="e.g., My Personal Diary"
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {NOTEBOOK_SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setDiaryName(s)}
                        style={{
                          fontSize: '0.75rem',
                          padding: '4px 10px',
                          borderRadius: 999,
                          background: diaryName === s ? 'var(--accent-soft)' : 'var(--bg-surface-elevated)',
                          border: `1px solid ${diaryName === s ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                          color: diaryName === s ? 'var(--text-primary)' : 'var(--text-secondary)',
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>
                    Short Description
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What will you write in this notebook?"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 8 }}>
                    Cover Illustration
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {NOTEBOOK_COVERS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setCoverId(c.id);
                          setAccentColor(c.accent);
                        }}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 10,
                          background: c.gradient,
                          color: '#fff',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          textAlign: 'left',
                          border: coverId === c.id ? '2px solid #fff' : '2px solid transparent',
                          boxShadow: coverId === c.id ? '0 0 12px rgba(255,255,255,0.28)' : 'none',
                        }}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', fontWeight: 600, marginBottom: 8 }}>
                    <Palette size={15} /> Choose Universe Theme
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {THEMES.map((t) => {
                      const active = state.theme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTheme(t.id)}
                          style={{
                            padding: '8px 10px',
                            borderRadius: 10,
                            background: 'var(--bg-surface-elevated)',
                            border: `1.5px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                            fontSize: '0.78rem',
                            fontWeight: 600,
                          }}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span
                              style={{
                                width: 12,
                                height: 12,
                                borderRadius: '50%',
                                background: `linear-gradient(135deg, ${t.previewColors[0]}, ${t.previewColors[1]})`,
                                border: '1px solid var(--border-strong)',
                              }}
                            />
                            {t.name}
                          </span>
                          {active && <Check size={13} color="var(--accent-primary)" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button type="submit" className="btn-primary" style={{ marginTop: 6, padding: '13px 22px', fontSize: '0.98rem' }}>
                  <Sparkles size={18} />
                  Open My Universe
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {stage === 'opening' && (
          <motion.div
            key="opening"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ textAlign: 'center', perspective: 1200 }}
          >
            <div style={{ position: 'relative', width: 230, height: 300, margin: '0 auto 24px' }}>
              {/* Glowing Inside Page */}
              <div
                className="paper-surface"
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '6px 18px 18px 6px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 24,
                }}
              >
                <Sparkles size={32} color="var(--accent-primary)" />
                <p className="font-handwritten" style={{ fontSize: '1.45rem', marginTop: 10 }}>
                  Page 1 awaits...
                </p>
              </div>

              {/* Animated Flipping Cover */}
              <motion.div
                initial={{ rotateY: 0 }}
                animate={{ rotateY: -135 }}
                transition={{ duration: 1.25, ease: 'easeInOut' }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  transformOrigin: 'left center',
                  borderRadius: '6px 18px 18px 6px',
                  background: createdCover.gradient,
                  borderLeft: `10px solid ${accentColor}`,
                  boxShadow: '0 24px 50px rgba(0,0,0,0.65)',
                  overflow: 'hidden',
                }}
              >
                <NotebookCoverArtwork motif={createdCover.motif} accent={accentColor} />
              </motion.div>
            </div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="font-display"
              style={{ fontSize: '1.2rem', fontWeight: 600 }}
            >
              Opening &ldquo;{diaryName}&rdquo;...
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
