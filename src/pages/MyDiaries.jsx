import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, BookOpen, Edit3, Trash2, FileText } from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { NOTEBOOK_COVERS } from '../data/catalog';
import { NotebookCoverArtwork } from '../components/AnimeIllustrations';
import NotebookModal from '../components/NotebookModal';
import { formatShortDate } from '../utils/dateUtils';

export default function MyDiaries() {
  const { state, createNotebook, updateNotebook, deleteNotebook, createEntry } = useUniverse();
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNotebook, setEditingNotebook] = useState(null);

  const handleSave = (data) => {
    if (editingNotebook) {
      updateNotebook(editingNotebook.id, data);
      setEditingNotebook(null);
    } else {
      const nb = createNotebook(data);
      createEntry(nb.id, { title: 'First Page', content: '' });
      navigate(`/diaries/${nb.id}`);
    }
  };

  const handleDelete = (e, nb) => {
    e.stopPropagation();
    if (window.confirm(`Delete "${nb.name}" and all its pages?`)) {
      deleteNotebook(nb.id);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="glass-card" style={{ padding: '18px 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <h1 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
            My Diaries &amp; Notebooks
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Create separate notebooks for every chapter of your life.
          </p>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setEditingNotebook(null);
            setModalOpen(true);
          }}
        >
          <Plus size={18} /> New Notebook
        </button>
      </div>

      {state.notebooks.length === 0 ? (
        <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
          <BookOpen size={42} color="var(--accent-primary)" style={{ margin: '0 auto 12px' }} />
          <h2 className="font-display" style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: 6 }}>
            No notebooks yet
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            Create your first notebook to start writing and scrapbooking.
          </p>
          <button type="button" className="btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={17} /> Create Notebook
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
            gap: 18,
          }}
        >
          {state.notebooks.map((nb) => {
            const cover = NOTEBOOK_COVERS.find((c) => c.id === nb.coverId) || NOTEBOOK_COVERS[0];
            const pageCount = state.entries.filter((e) => e.notebookId === nb.id).length;
            return (
              <motion.div
                key={nb.id}
                whileHover={{ y: -6, rotate: -0.8 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                onClick={() => navigate(`/diaries/${nb.id}`)}
                style={{
                  cursor: 'pointer',
                  borderRadius: '8px 20px 20px 8px',
                  background: cover.gradient,
                  borderLeft: `10px solid ${nb.accentColor || cover.accent}`,
                  minHeight: 300,
                  padding: 20,
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 20px 40px -14px rgba(0,0,0,0.55)',
                }}
              >
                <NotebookCoverArtwork motif={cover.motif} accent={nb.accentColor || cover.accent} />

                {/* Top Actions */}
                <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      padding: '4px 9px',
                      borderRadius: 999,
                      background: 'rgba(0,0,0,0.35)',
                      color: '#fff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <FileText size={12} /> {pageCount} {pageCount === 1 ? 'page' : 'pages'}
                  </span>

                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingNotebook(nb);
                        setModalOpen(true);
                      }}
                      title="Edit notebook"
                      style={{
                        padding: 6,
                        borderRadius: 8,
                        background: 'rgba(0,0,0,0.38)',
                        color: '#fff',
                      }}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, nb)}
                      title="Delete notebook"
                      style={{
                        padding: 6,
                        borderRadius: 8,
                        background: 'rgba(0,0,0,0.38)',
                        color: '#fca5a5',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Bottom Info */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    background: 'linear-gradient(to top, rgba(0,0,0,0.72), transparent)',
                    margin: -20,
                    padding: '28px 20px 20px',
                  }}
                >
                  <h3 className="font-display" style={{ color: '#fff', fontSize: '1.25rem', fontWeight: 700, marginBottom: 4 }}>
                    {nb.name}
                  </h3>
                  {nb.description && (
                    <p
                      style={{
                        color: 'rgba(255,255,255,0.8)',
                        fontSize: '0.8rem',
                        marginBottom: 8,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {nb.description}
                    </p>
                  )}
                  <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.65)' }}>
                    Updated {formatShortDate(nb.updatedAt)}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <NotebookModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingNotebook(null);
        }}
        onSave={handleSave}
        initialNotebook={editingNotebook}
      />
    </motion.div>
  );
}
