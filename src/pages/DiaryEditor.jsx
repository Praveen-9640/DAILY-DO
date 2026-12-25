import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Sticker,
  ImagePlus,
  Check,
  Sparkles,
  X,
  Undo2,
  Redo2,
  Type,
  FileText,
} from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';
import { DIARY_FONTS, PAPER_STYLES, STICKER_CATEGORIES, WASHI_TAPES } from '../data/catalog';
import { formatShortDate, formatTime } from '../utils/dateUtils';
import { compressImageFile, deletePhotoFromDb, savePhotoToDb } from '../utils/photoDb';
import { StickerSvg } from '../components/AnimeIllustrations';
import ScrapbookItem from '../components/ScrapbookItem';

export default function DiaryEditor() {
  const { notebookId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { state, userId, lastSaveOk, reportStorageError, createEntry, updateEntry, deleteEntry } = useUniverse();

  const notebook = state.notebooks.find((n) => n.id === notebookId);
  const notebookEntries = state.entries.filter((e) => e.notebookId === notebookId);

  const [search, setSearch] = useState('');
  const [activeEntryId, setActiveEntryId] = useState(searchParams.get('entry') || notebookEntries[0]?.id || null);
  const [saveState, setSaveState] = useState('Saved');
  const [uploadError, setUploadError] = useState('');
  const [studioOpen, setStudioOpen] = useState(true);
  const [activeStickerCat, setActiveStickerCat] = useState(STICKER_CATEGORIES[0].id);
  const [stickerSearch, setStickerSearch] = useState('');
  const [selectedDecId, setSelectedDecId] = useState(null);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  const editorRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const saveTimerRef = useRef(null);

  const activeEntry = notebookEntries.find((e) => e.id === activeEntryId) || notebookEntries[0] || null;

  useEffect(() => {
    if (activeEntry && activeEntry.id !== activeEntryId) {
      setActiveEntryId(activeEntry.id);
    }
  }, [activeEntry, activeEntryId]);

  // Sync contentEditable when switching entry
  useEffect(() => {
    if (editorRef.current && activeEntry) {
      if (editorRef.current.innerHTML !== activeEntry.content) {
        editorRef.current.innerHTML = activeEntry.content || '';
      }
    }
    setSelectedDecId(null);
    setUndoStack([]);
    setRedoStack([]);
  }, [activeEntry?.id]);

  if (!notebook) {
    return (
      <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
        <h2 className="font-display" style={{ marginBottom: 10 }}>Notebook not found</h2>
        <button type="button" className="btn-primary" onClick={() => navigate('/diaries')}>
          Back to My Diaries
        </button>
      </div>
    );
  }

  const filteredEntries = notebookEntries.filter((e) => {
    const q = search.toLowerCase();
    return (
      (e.title || '').toLowerCase().includes(q) ||
      (e.content || '').replace(/<[^>]+>/g, ' ').toLowerCase().includes(q)
    );
  });

  const handleNewPage = () => {
    const created = createEntry(notebook.id, { title: '', content: '' });
    setActiveEntryId(created.id);
    setSearchParams({ entry: created.id });
  };

  const triggerAutoSave = (entryId, updates) => {
    setSaveState('Saving...');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      updateEntry(entryId, updates);
      setSaveState('Saved');
    }, 320);
  };

  const execFormat = (cmd, val = null) => {
    document.execCommand(cmd, false, val);
    if (editorRef.current && activeEntry) {
      triggerAutoSave(activeEntry.id, { content: editorRef.current.innerHTML });
    }
  };

  const pushUndoSnapshot = () => {
    if (!activeEntry) return;
    const snap = JSON.parse(JSON.stringify(activeEntry.decorations || []));
    setUndoStack((prev) => [...prev.slice(-19), snap]);
    setRedoStack([]);
  };

  const handleUndoScrapbook = () => {
    if (!activeEntry || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    const current = JSON.parse(JSON.stringify(activeEntry.decorations || []));
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, current]);
    updateEntry(activeEntry.id, { decorations: previous });
    setSelectedDecId(null);
  };

  const handleRedoScrapbook = () => {
    if (!activeEntry || redoStack.length === 0) return;
    const nextDecs = redoStack[redoStack.length - 1];
    const current = JSON.parse(JSON.stringify(activeEntry.decorations || []));
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, current]);
    updateEntry(activeEntry.id, { decorations: nextDecs });
    setSelectedDecId(null);
  };

  const addStickerToPage = (sticker) => {
    if (!activeEntry) return;
    pushUndoSnapshot();
    const count = activeEntry.decorations?.length || 0;
    const maxW = canvasRef.current ? Math.max(120, canvasRef.current.clientWidth - 110) : 260;
    const newDec = {
      id: `dec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'sticker',
      svgId: sticker.svgId || null,
      content: sticker.content || null,
      x: Math.min(maxW, 36 + (count * 56) % maxW),
      y: 220 + (count * 44) % 220,
      width: 72,
      rotation: 0,
    };
    updateEntry(activeEntry.id, { decorations: [...(activeEntry.decorations || []), newDec] });
    setSelectedDecId(newDec.id);
  };

  const addTapeToPage = (tape) => {
    if (!activeEntry) return;
    pushUndoSnapshot();
    const count = activeEntry.decorations?.length || 0;
    const maxW = canvasRef.current ? Math.max(140, canvasRef.current.clientWidth - 170) : 220;
    const newDec = {
      id: `dec-${Date.now()}`,
      type: 'tape',
      tapeId: tape.id,
      x: Math.min(maxW, 48 + (count * 40) % maxW),
      y: 210 + (count * 38) % 200,
      width: 150,
      rotation: -6,
    };
    updateEntry(activeEntry.id, { decorations: [...(activeEntry.decorations || []), newDec] });
    setSelectedDecId(newDec.id);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeEntry) return;
    setUploadError('');
    try {
      const compressedBlob = await compressImageFile(file);
      const photoId = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const saveRes = await savePhotoToDb(photoId, compressedBlob, userId);
      if (!saveRes.ok) {
        const msg = saveRes.isQuota
          ? 'Not enough browser storage space to save this photo. Try exporting a backup and removing old photos.'
          : 'Could not save this photo to local storage. Please try another image.';
        setUploadError(msg);
        reportStorageError('Photo Upload Failed', msg, saveRes.isQuota);
        e.target.value = '';
        return;
      }

      pushUndoSnapshot();
      const newPhoto = {
        id: `dec-${Date.now()}`,
        type: 'photo',
        photoId,
        caption: 'Sweet memory ✨',
        x: 48,
        y: 220,
        width: 185,
        rotation: -3,
      };
      updateEntry(activeEntry.id, { decorations: [...(activeEntry.decorations || []), newPhoto] });
      setSelectedDecId(newPhoto.id);
    } catch (err) {
      console.error('Photo upload error:', err);
      setUploadError('Could not process this image file. Please select a valid image.');
    }
    e.target.value = '';
  };

  const updateDecoration = (decId, patch) => {
    if (!activeEntry) return;
    const next = (activeEntry.decorations || []).map((d) => (d.id === decId ? { ...d, ...patch } : d));
    updateEntry(activeEntry.id, { decorations: next });
  };

  const deleteDecoration = (decId) => {
    if (!activeEntry) return;
    pushUndoSnapshot();
    const target = (activeEntry.decorations || []).find((d) => d.id === decId);
    if (target && target.type === 'photo' && target.photoId) {
      deletePhotoFromDb(target.photoId, userId);
    }
    const next = (activeEntry.decorations || []).filter((d) => d.id !== decId);
    updateEntry(activeEntry.id, { decorations: next });
    if (selectedDecId === decId) setSelectedDecId(null);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top Bar */}
      <div className="glass-card" style={{ padding: '14px 18px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="button" className="btn-ghost" onClick={() => navigate('/diaries')}>
            <ArrowLeft size={17} /> Shelf
          </button>
          <div>
            <h1 className="font-display" style={{ fontSize: '1.25rem', fontWeight: 700 }}>{notebook.name}</h1>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {notebookEntries.length} {notebookEntries.length === 1 ? 'page' : 'pages'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {activeEntry && (
            <span
              style={{
                fontSize: '0.8rem',
                color: !lastSaveOk ? 'var(--danger)' : 'var(--success)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Check size={14} /> {!lastSaveOk ? 'Save Failed' : saveState}
            </span>
          )}
          <button type="button" className="btn-secondary" onClick={() => setStudioOpen((s) => !s)}>
            <Sticker size={16} color="var(--accent-secondary)" />
            {studioOpen ? 'Hide Scrapbook Studio' : 'Scrapbook & Stickers'}
          </button>
          <button type="button" className="btn-primary" onClick={handleNewPage}>
            <Plus size={16} /> New Page
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: studioOpen ? '195px minmax(0, 1fr) 230px' : '195px minmax(0, 1fr)', gap: 14, alignItems: 'start' }} className="diary-grid">
        {/* Left: Pages List */}
        <aside className="glass-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, maxHeight: '76vh', overflowY: 'auto' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="input-field"
              placeholder="Search pages..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 30, fontSize: '0.84rem' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {filteredEntries.map((entry) => {
              const active = activeEntry?.id === entry.id;
              return (
                <div
                  key={entry.id}
                  onClick={() => {
                    setActiveEntryId(entry.id);
                    setSearchParams({ entry: entry.id });
                  }}
                  style={{
                    cursor: 'pointer',
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: active ? 'var(--accent-soft)' : 'var(--bg-surface-elevated)',
                    border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {entry.title || 'Untitled Page'}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {formatShortDate(entry.dateKey)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: 4, color: 'var(--danger)' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm('Delete this diary page?')) {
                        deleteEntry(entry.id);
                      }
                    }}
                    title="Delete page"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
            {filteredEntries.length === 0 && (
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', textAlign: 'center', padding: 12 }}>
                No pages found.
              </p>
            )}
          </div>
        </aside>

        {/* Center: Paper Notebook Editor + Scrapbook Canvas */}
        {activeEntry ? (() => {
          const activePaper = PAPER_STYLES.find((p) => p.id === (activeEntry.paperStyle || 'lined')) || PAPER_STYLES[0];
          const activeFont = DIARY_FONTS.find((f) => f.id === (activeEntry.fontStyle || 'serif')) || DIARY_FONTS[0];
          return (
          <section
            ref={canvasRef}
            onClick={() => setSelectedDecId(null)}
            className={activePaper.className}
            style={{
              borderRadius: 16,
              padding: activePaper.id === 'lined' ? '22px 24px 22px 50px' : '22px 24px',
              minHeight: 520,
              minWidth: 0,
              position: 'relative',
              overflow: 'hidden',
              transition: 'padding 0.2s ease',
            }}
          >
            {/* Date & Time Stamp */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <span>{formatShortDate(activeEntry.dateKey)} · {formatTime(activeEntry.createdAt)}</span>
              <span>
                {(activeEntry.decorations || []).length}{' '}
                {(activeEntry.decorations || []).length === 1 ? 'scrapbook item' : 'scrapbook items'}
              </span>
            </div>

            {/* Page Title */}
            <input
              type="text"
              className="font-display"
              placeholder="Give this page a title..."
              value={activeEntry.title}
              onChange={(e) => triggerAutoSave(activeEntry.id, { title: e.target.value })}
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '1.7rem',
                fontWeight: 800,
                marginBottom: 14,
              }}
            />

            {/* Formatting + Paper + Font Toolbar */}
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '6px 10px',
                borderRadius: 12,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                marginBottom: 18,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                <button type="button" className="btn-ghost" style={{ padding: '6px 8px' }} onClick={() => execFormat('bold')} title="Bold"><Bold size={15} /></button>
                <button type="button" className="btn-ghost" style={{ padding: '6px 8px' }} onClick={() => execFormat('italic')} title="Italic"><Italic size={15} /></button>
                <button type="button" className="btn-ghost" style={{ padding: '6px 8px' }} onClick={() => execFormat('underline')} title="Underline"><Underline size={15} /></button>
                <button type="button" className="btn-ghost" style={{ padding: '6px 8px' }} onClick={() => execFormat('formatBlock', 'H1')} title="Heading 1"><Heading1 size={15} /></button>
                <button type="button" className="btn-ghost" style={{ padding: '6px 8px' }} onClick={() => execFormat('formatBlock', 'H2')} title="Heading 2"><Heading2 size={15} /></button>
                <button type="button" className="btn-ghost" style={{ padding: '6px 8px' }} onClick={() => execFormat('insertUnorderedList')} title="Bullet list"><List size={15} /></button>
                <button type="button" className="btn-ghost" style={{ padding: '6px 8px' }} onClick={() => execFormat('insertOrderedList')} title="Numbered list"><ListOrdered size={15} /></button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  <FileText size={13} />
                  <select
                    aria-label="Paper style"
                    value={activePaper.id}
                    onChange={(e) => updateEntry(activeEntry.id, { paperStyle: e.target.value })}
                    className="input-field"
                    style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto' }}
                  >
                    {PAPER_STYLES.map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>
                </label>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  <Type size={13} />
                  <select
                    aria-label="Writing font"
                    value={activeFont.id}
                    onChange={(e) => updateEntry(activeEntry.id, { fontStyle: e.target.value })}
                    className="input-field"
                    style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto' }}
                  >
                    {DIARY_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>{f.label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* Editable Writing Area */}
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              data-placeholder="Start writing your thoughts, stories, or reflections..."
              className={`diary-editable ${activeFont.className}`}
              onInput={(e) => triggerAutoSave(activeEntry.id, { content: e.currentTarget.innerHTML })}
              style={{
                minHeight: 400,
                outline: 'none',
                fontSize: activeFont.size,
                lineHeight: '32px',
                position: 'relative',
                zIndex: 5,
              }}
            />

            {/* Scrapbook Decorations Layer */}
            {(activeEntry.decorations || []).map((dec) => (
              <ScrapbookItem
                key={dec.id}
                item={dec}
                selected={selectedDecId === dec.id}
                onSelect={setSelectedDecId}
                onInteractionStart={pushUndoSnapshot}
                onChange={updateDecoration}
                onDelete={deleteDecoration}
                containerRef={canvasRef}
              />
            ))}
          </section>
          );
        })() : (
          <section className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
            <Sparkles size={36} color="var(--accent-primary)" style={{ margin: '0 auto 12px' }} />
            <h2 className="font-display" style={{ marginBottom: 8 }}>This notebook is empty</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>Create your first page to start writing.</p>
            <button type="button" className="btn-primary" onClick={handleNewPage}>
              <Plus size={16} /> Create First Page
            </button>
          </section>
        )}

        {/* Right: Sticker & Scrapbook Studio */}
        <AnimatePresence>
          {studioOpen && activeEntry && (
            <motion.aside
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              className="glass-card"
              style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '76vh', overflowY: 'auto' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700 }}>Scrapbook Studio</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: 5, opacity: undoStack.length ? 1 : 0.4 }}
                    disabled={undoStack.length === 0}
                    onClick={handleUndoScrapbook}
                    title="Undo scrapbook change"
                    aria-label="Undo scrapbook change"
                  >
                    <Undo2 size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: 5, opacity: redoStack.length ? 1 : 0.4 }}
                    disabled={redoStack.length === 0}
                    onClick={handleRedoScrapbook}
                    title="Redo scrapbook change"
                    aria-label="Redo scrapbook change"
                  >
                    <Redo2 size={15} />
                  </button>
                  <button type="button" className="btn-ghost" style={{ padding: 4 }} onClick={() => setStudioOpen(false)} aria-label="Close studio">
                    <X size={15} />
                  </button>
                </div>
              </div>

              {/* Photo Upload -> Polaroid */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                style={{ display: 'none' }}
              />
              <button type="button" className="btn-primary" onClick={() => fileInputRef.current?.click()} style={{ width: '100%' }}>
                <ImagePlus size={16} /> Add Polaroid Photo
              </button>
              {uploadError && (
                <div
                  role="alert"
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--danger)',
                    background: 'rgba(248, 113, 113, 0.12)',
                    border: '1px solid rgba(248, 113, 113, 0.35)',
                    borderRadius: 10,
                    padding: '8px 10px',
                  }}
                >
                  {uploadError}
                </div>
              )}

              {/* Washi Tapes */}
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>WASHI TAPES</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {WASHI_TAPES.map((tape) => (
                    <button
                      key={tape.id}
                      type="button"
                      onClick={() => addTapeToPage(tape)}
                      style={{
                        height: 22,
                        borderRadius: 6,
                        background: tape.pattern,
                        border: '1px solid var(--border-subtle)',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#fff',
                        textShadow: '0 1px 3px rgba(0,0,0,0.7)',
                      }}
                    >
                      {tape.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sticker Categories & Search */}
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>STICKERS</div>
                <div style={{ position: 'relative', marginBottom: 8 }}>
                  <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Search all stickers..."
                    value={stickerSearch}
                    onChange={(e) => setStickerSearch(e.target.value)}
                    style={{ paddingLeft: 29, paddingTop: 6, paddingBottom: 6, fontSize: '0.8rem' }}
                  />
                </div>
                {!stickerSearch.trim() && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 10 }}>
                    {STICKER_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveStickerCat(cat.id)}
                        style={{
                          fontSize: '0.72rem',
                          padding: '4px 8px',
                          borderRadius: 999,
                          background: activeStickerCat === cat.id ? 'var(--accent-gradient)' : 'var(--bg-surface-elevated)',
                          color: activeStickerCat === cat.id ? '#fff' : 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {(stickerSearch.trim()
                    ? STICKER_CATEGORIES.flatMap((c) => c.items).filter((st) =>
                        st.label.toLowerCase().includes(stickerSearch.trim().toLowerCase())
                      )
                    : STICKER_CATEGORIES.find((c) => c.id === activeStickerCat)?.items || []
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => addStickerToPage(st)}
                      title={st.label}
                      style={{
                        padding: 8,
                        borderRadius: 10,
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                      }}
                    >
                      {st.svgId ? <StickerSvg svgId={st.svgId} size={36} /> : <span style={{ fontSize: '1.5rem' }}>{st.content}</span>}
                    </button>
                  ))}
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      <style>{`
        @media (max-width: 1080px) {
          .diary-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </motion.div>
  );
}
