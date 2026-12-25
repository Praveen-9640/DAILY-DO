import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Camera, Calendar, BookOpen } from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { MOODS } from '../data/catalog';
import { formatShortDate } from '../utils/dateUtils';
import { getPhotoRenderUrl } from '../utils/photoDb';

function MemoryPhotoCard({ photo, userId, entryTitle, dateKey, onOpen }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let active = true;
    let objectUrlToRevoke = null;
    if (photo.photoId) {
      getPhotoRenderUrl(photo.photoId, userId).then((res) => {
        if (!active) {
          if (res?.isObjectUrl && res.url) URL.revokeObjectURL(res.url);
          return;
        }
        if (res?.url) {
          if (res.isObjectUrl) objectUrlToRevoke = res.url;
          setUrl(res.url);
        }
      });
    }
    return () => {
      active = false;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [photo.photoId, userId]);

  if (!url) return null;

  return (
    <motion.div
      whileHover={{ y: -4, rotate: 0 }}
      onClick={onOpen}
      style={{
        cursor: 'pointer',
        background: '#fff',
        padding: '10px 10px 14px',
        borderRadius: 6,
        boxShadow: '0 14px 28px rgba(0,0,0,0.35)',
        color: '#222',
        transform: 'rotate(-1.5deg)',
      }}
    >
      <img src={url} alt={photo.caption || entryTitle} style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 3 }} />
      <div className="font-handwritten" style={{ fontSize: '1.1rem', textAlign: 'center', marginTop: 8 }}>
        {photo.caption || entryTitle || 'Memory'}
      </div>
      <div style={{ fontSize: '0.72rem', color: '#6b7280', textAlign: 'center' }}>{formatShortDate(dateKey)}</div>
    </motion.div>
  );
}

export default function MemoriesPage() {
  const { state, userId } = useUniverse();
  const navigate = useNavigate();
  const [dateFilter, setDateFilter] = useState('');

  const filteredEntries = dateFilter
    ? state.entries.filter((e) => e.dateKey === dateFilter)
    : state.entries;

  const photoItems = [];
  filteredEntries.forEach((entry) => {
    (entry.decorations || []).forEach((dec) => {
      if (dec.type === 'photo') {
        photoItems.push({ dec, entry });
      }
    });
  });

  const moodList = Object.entries(state.moods)
    .filter(([key]) => !dateFilter || key === dateFilter)
    .sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="glass-card" style={{ padding: '18px 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <h1 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Camera size={24} color="var(--accent-secondary)" /> Memories
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Revisit your diary pages, Polaroid snapshots, and past moods.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={16} color="var(--text-muted)" />
          <input type="date" className="input-field" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} style={{ width: 160 }} />
          {dateFilter && (
            <button type="button" className="btn-secondary" onClick={() => setDateFilter('')}>
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Polaroid Gallery */}
      {photoItems.length > 0 && (
        <section className="glass-card" style={{ padding: 22 }}>
          <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 16 }}>
            Polaroid Snapshots
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 20 }}>
            {photoItems.map(({ dec, entry }) => (
              <MemoryPhotoCard
                key={dec.id}
                photo={dec}
                userId={userId}
                entryTitle={entry.title}
                dateKey={entry.dateKey}
                onOpen={() => navigate(`/diaries/${entry.notebookId}?entry=${entry.id}`)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Past Entries & Moods */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        <section className="glass-card" style={{ padding: 22 }}>
          <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={18} color="var(--accent-primary)" /> Diary Timeline ({filteredEntries.length})
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredEntries.map((entry) => {
              const nb = state.notebooks.find((n) => n.id === entry.notebookId);
              const snippet = entry.content.replace(/<[^>]+>/g, ' ').trim();
              return (
                <div
                  key={entry.id}
                  onClick={() => navigate(`/diaries/${entry.notebookId}?entry=${entry.id}`)}
                  style={{
                    cursor: 'pointer',
                    padding: 12,
                    borderRadius: 12,
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{nb?.name || 'Notebook'}</span>
                    <span>{formatShortDate(entry.dateKey)}</span>
                  </div>
                  <div style={{ fontWeight: 700, marginTop: 2 }}>{entry.title || 'Untitled Page'}</div>
                  {snippet && (
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {snippet}
                    </p>
                  )}
                </div>
              );
            })}
            {filteredEntries.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No diary entries found for this filter.</p>
            )}
          </div>
        </section>

        <section className="glass-card" style={{ padding: 22 }}>
          <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 14 }}>
            Mood History ({moodList.length})
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {moodList.map(([dateKey, rec]) => {
              const m = MOODS.find((item) => item.id === rec.mood);
              return (
                <div
                  key={dateKey}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <span style={{ fontSize: '1.6rem' }}>{m?.emoji || '✨'}</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                      {m?.label || rec.mood} · <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{formatShortDate(dateKey)}</span>
                    </div>
                    {rec.note && <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{rec.note}</div>}
                  </div>
                </div>
              );
            })}
            {moodList.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No moods recorded yet.</p>
            )}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
