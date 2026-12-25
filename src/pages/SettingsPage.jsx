import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  Palette,
  Check,
  Download,
  Upload,
  RotateCcw,
  User,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useUniverse, validateBackupPayload } from '../context/UniverseContext';
import { THEMES } from '../data/catalog';
import { getStorageEstimate, requestPersistentStorage } from '../utils/photoDb';

function formatBytes(bytes = 0) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(2)} ${units[idx]}`;
}

export default function SettingsPage() {
  const { state, setTheme, setUserName, exportData, importData, resetUniverse } = useUniverse();
  const [nameInput, setNameInput] = useState(state.userName);
  const [savedNotice, setSavedNotice] = useState('');
  const [backupError, setBackupError] = useState('');
  const [pendingImport, setPendingImport] = useState(null); // { jsonText, summary }
  const [busy, setBusy] = useState(false);

  const [storageInfo, setStorageInfo] = useState({
    loading: true,
    supported: false,
    usage: 0,
    quota: 0,
    percent: 0,
    persisted: null,
  });

  const importRef = useRef(null);

  const refreshStorage = async () => {
    setStorageInfo((prev) => ({ ...prev, loading: true }));
    const info = await getStorageEstimate();
    setStorageInfo({ loading: false, ...info });
  };

  useEffect(() => {
    refreshStorage();
  }, []);

  const handleSaveName = (e) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setUserName(nameInput.trim());
    setSavedNotice('Name updated!');
    setTimeout(() => setSavedNotice(''), 1800);
  };

  const handleExport = async () => {
    setBackupError('');
    setBusy(true);
    try {
      const json = await exportData();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dailydo-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setSavedNotice('Backup exported!');
      setTimeout(() => setSavedNotice(''), 2200);
    } catch {
      setBackupError('Could not generate backup file.');
    } finally {
      setBusy(false);
    }
  };

  const handleImportFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupError('');
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const jsonText = ev.target.result;
        const { summary } = validateBackupPayload(jsonText);
        setPendingImport({ jsonText, summary });
      } catch (err) {
        setBackupError(err?.message || 'Invalid backup file.');
      }
    };
    reader.onerror = () => setBackupError('Could not read the selected file.');
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    setBusy(true);
    setBackupError('');
    try {
      await importData(pendingImport.jsonText);
      setPendingImport(null);
      setSavedNotice('Backup restored!');
      setTimeout(() => setSavedNotice(''), 2400);
      await refreshStorage();
    } catch (err) {
      setBackupError(err?.message || 'Failed to restore backup. Existing data was preserved.');
      setPendingImport(null);
    } finally {
      setBusy(false);
    }
  };

  const handleRequestPersist = async () => {
    await requestPersistentStorage();
    await refreshStorage();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="glass-card" style={{ padding: '18px 20px' }}>
        <h1 className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Settings size={24} color="var(--accent-primary)" /> Settings &amp; Themes
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Customize your atmosphere, profile, browser storage, and local backups.
        </p>
      </div>

      {/* Theme Switcher */}
      <section className="glass-card" style={{ padding: 24 }}>
        <h2 className="font-display" style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Palette size={19} color="var(--accent-secondary)" /> Universe Themes
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
          {THEMES.map((t) => {
            const active = state.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: 'var(--bg-surface-elevated)',
                  border: `2px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                  boxShadow: active ? 'var(--accent-glow)' : 'none',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {t.previewColors.map((c) => (
                      <span key={c} style={{ width: 18, height: 18, borderRadius: '50%', background: c, border: '1px solid var(--border-strong)' }} />
                    ))}
                  </div>
                  {active && <Check size={16} color="var(--accent-primary)" />}
                </div>
                <div>
                  <div className="font-display" style={{ fontWeight: 700, fontSize: '1rem' }}>{t.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Profile & Local Data / Storage */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 20 }}>
        <form onSubmit={handleSaveName} className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={18} color="var(--accent-primary)" /> Personalize Greeting
          </h2>
          <input className="input-field" value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="Your name..." />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--success)' }}>{savedNotice}</span>
            <button type="submit" className="btn-primary">Save Name</button>
          </div>
        </form>

        <section className="glass-card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <HardDrive size={18} color="var(--accent-secondary)" /> Local Data &amp; Backups
            </h2>
            <button type="button" className="btn-ghost" onClick={refreshStorage} style={{ fontSize: '0.78rem', padding: '5px 8px' }}>
              <RefreshCw size={13} /> Refresh
            </button>
          </div>

          {/* Storage Usage & Persistence Monitor */}
          <div
            style={{
              padding: 14,
              borderRadius: 14,
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {storageInfo.supported ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600 }}>
                  <span>Estimated Storage Used</span>
                  <span style={{ color: 'var(--accent-secondary)' }}>
                    {formatBytes(storageInfo.usage)} / {formatBytes(storageInfo.quota)} ({storageInfo.percent}%)
                  </span>
                </div>
                <div style={{ height: 8, borderRadius: 999, background: 'var(--border-subtle)', overflow: 'hidden' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(2, storageInfo.percent)}%` }}
                    transition={{ duration: 0.45 }}
                    style={{
                      height: '100%',
                      borderRadius: 999,
                      background: storageInfo.percent > 85 ? 'var(--danger)' : 'var(--accent-gradient)',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <ShieldCheck size={14} color={storageInfo.persisted ? 'var(--success)' : 'var(--warning)'} />
                    Persistent Storage:{' '}
                    <strong>
                      {storageInfo.persisted === true
                        ? 'Granted (Protected)'
                        : storageInfo.persisted === false
                        ? 'Best-Effort'
                        : 'Unknown'}
                    </strong>
                  </span>
                  {storageInfo.persisted === false && (
                    <button type="button" className="btn-ghost" onClick={handleRequestPersist} style={{ fontSize: '0.76rem', padding: '3px 8px' }}>
                      Request Persistence
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Storage quota estimation is not supported in this browser.
              </div>
            )}
          </div>

          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Browser storage is local to this device and can still be cleared by browser settings or OS cleanup—export a JSON backup regularly.
          </p>

          {backupError && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: 'rgba(248, 113, 113, 0.14)',
                border: '1px solid rgba(248, 113, 113, 0.35)',
                color: 'var(--danger)',
                fontSize: '0.82rem',
              }}
            >
              {backupError}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="btn-secondary" onClick={handleExport} disabled={busy}>
              <Download size={15} /> Export JSON
            </button>
            <input ref={importRef} type="file" accept="application/json" onChange={handleImportFileSelect} style={{ display: 'none' }} />
            <button type="button" className="btn-secondary" onClick={() => importRef.current?.click()} disabled={busy}>
              <Upload size={15} /> Import JSON
            </button>
            <button
              type="button"
              className="btn-secondary"
              style={{ color: 'var(--danger)' }}
              disabled={busy}
              onClick={async () => {
                if (window.confirm('Reset all DAILYDO data (including uploaded photos) and return to the Welcome screen?')) {
                  await resetUniverse();
                }
              }}
            >
              <RotateCcw size={15} /> Reset Universe
            </button>
          </div>
        </section>
      </div>

      {/* Import Confirmation Modal */}
      <AnimatePresence>
        {pendingImport && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !busy && setPendingImport(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(4, 7, 16, 0.72)',
              backdropFilter: 'blur(8px)',
              zIndex: 1200,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card"
              style={{ maxWidth: 460, width: '100%', padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AlertTriangle size={22} color="var(--warning)" />
                <h3 className="font-display" style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                  Replace Current Data?
                </h3>
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Importing this backup will replace your current notebooks, diary entries, tasks, and photos.
              </p>
              <div
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.84rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <div><strong>Notebooks:</strong> {pendingImport.summary.notebooksCount}</div>
                <div><strong>Diary Entries:</strong> {pendingImport.summary.entriesCount}</div>
                <div><strong>Tasks:</strong> {pendingImport.summary.tasksCount}</div>
                <div><strong>Photos:</strong> {pendingImport.summary.photosCount}</div>
                {pendingImport.summary.exportedAt && (
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.76rem', marginTop: 4 }}>
                    Exported: {new Date(pendingImport.summary.exportedAt).toLocaleString()}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setPendingImport(null)} disabled={busy}>
                  Cancel
                </button>
                <button type="button" className="btn-primary" onClick={confirmImport} disabled={busy}>
                  {busy ? 'Restoring...' : 'Confirm & Restore'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
