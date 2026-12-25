import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, RotateCw, Trash2, Maximize2 } from 'lucide-react';
import { getPhotoRenderUrl } from '../utils/photoDb';
import { useUniverse } from '../context/UniverseContext';
import { StickerSvg } from './AnimeIllustrations';
import { WASHI_TAPES } from '../data/catalog';

export default function ScrapbookItem({
  item,
  selected,
  onSelect,
  onInteractionStart,
  onChange,
  onDelete,
  containerRef,
}) {
  const { userId } = useUniverse();
  const [photoUrl, setPhotoUrl] = useState(item.src || null);
  const [photoMissing, setPhotoMissing] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const dragState = useRef(null);

  useEffect(() => {
    const el = containerRef?.current;
    if (!el) return;
    const measure = () => setContainerWidth(el.clientWidth || 0);
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(measure);
      obs.observe(el);
      return () => obs.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [containerRef]);

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke = null;

    if (item.type === 'photo' && item.photoId) {
      getPhotoRenderUrl(item.photoId, userId).then((res) => {
        if (!active) {
          if (res?.isObjectUrl && res.url) URL.revokeObjectURL(res.url);
          return;
        }
        if (res?.url) {
          if (res.isObjectUrl) objectUrlToRevoke = res.url;
          setPhotoUrl(res.url);
          setPhotoMissing(false);
        } else {
          setPhotoMissing(true);
        }
      });
    }
    return () => {
      active = false;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [item.type, item.photoId, userId]);

  const startDrag = (e) => {
    if (e.target.tagName === 'INPUT') return;
    e.stopPropagation();
    onSelect(item.id);
    if (onInteractionStart) onInteractionStart();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = item.x;
    const origY = item.y;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const maxW = containerRef?.current ? containerRef.current.clientWidth - 40 : 600;
      const maxH = containerRef?.current ? containerRef.current.clientHeight - 40 : 600;
      onChange(item.id, {
        x: Math.max(0, Math.min(maxW, origX + dx)),
        y: Math.max(0, Math.min(maxH, origY + dy)),
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startResize = (e) => {
    e.stopPropagation();
    if (onInteractionStart) onInteractionStart();
    const startX = e.clientX;
    const origSize = item.width || 80;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const next = Math.max(44, Math.min(320, origSize + dx));
      onChange(item.id, { width: next });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const width = item.width || (item.type === 'photo' ? 185 : item.type === 'tape' ? 140 : 72);
  const effectiveLeft = containerWidth
    ? Math.max(8, Math.min(item.x, containerWidth - width - 10))
    : item.x;

  return (
    <div
      ref={dragState}
      onPointerDown={startDrag}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item.id);
      }}
      style={{
        position: 'absolute',
        left: effectiveLeft,
        top: item.y,
        width,
        transform: `rotate(${item.rotation || 0}deg)`,
        cursor: 'grab',
        userSelect: 'none',
        touchAction: 'none',
        zIndex: selected ? 40 : 20,
        outline: selected ? '2px dashed var(--accent-primary)' : 'none',
        outlineOffset: 4,
        borderRadius: 8,
      }}
    >
      {/* Controls when selected */}
      {selected && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            top: -32,
            right: 0,
            display: 'flex',
            gap: 4,
            background: 'var(--bg-surface-solid)',
            border: '1px solid var(--border-strong)',
            borderRadius: 8,
            padding: '3px 5px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
            zIndex: 50,
          }}
        >
          <button
            type="button"
            title="Rotate -15°"
            onClick={() => {
              if (onInteractionStart) onInteractionStart();
              onChange(item.id, { rotation: ((item.rotation || 0) - 15 + 360) % 360 });
            }}
            style={{ padding: 3, color: 'var(--text-primary)' }}
          >
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            title="Rotate +15°"
            onClick={() => {
              if (onInteractionStart) onInteractionStart();
              onChange(item.id, { rotation: ((item.rotation || 0) + 15) % 360 });
            }}
            style={{ padding: 3, color: 'var(--text-primary)' }}
          >
            <RotateCw size={13} />
          </button>
          <button
            type="button"
            title="Delete decoration"
            onClick={() => onDelete(item.id)}
            style={{ padding: 3, color: 'var(--danger)' }}
          >
            <Trash2 size={13} />
          </button>
        </div>
      )}

      {/* Resize handle */}
      {selected && (
        <div
          onPointerDown={startResize}
          title="Drag to resize"
          style={{
            position: 'absolute',
            bottom: -10,
            right: -10,
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: 'var(--accent-primary)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'nwse-resize',
            touchAction: 'none',
            zIndex: 50,
          }}
        >
          <Maximize2 size={10} />
        </div>
      )}

      {/* Render by type */}
      {item.type === 'sticker' && item.svgId && (
        <div style={{ display: 'flex', justifyContent: 'center', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.25))' }}>
          <StickerSvg svgId={item.svgId} size={width} />
        </div>
      )}

      {item.type === 'sticker' && item.content && (
        <div
          style={{
            fontSize: width * 0.72,
            lineHeight: 1.05,
            textAlign: 'center',
            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.25))',
          }}
        >
          {item.content}
        </div>
      )}

      {item.type === 'tape' && (
        <div
          style={{
            width: '100%',
            height: 28,
            background: (WASHI_TAPES.find((t) => t.id === item.tapeId) || WASHI_TAPES[0]).pattern,
            opacity: 0.9,
            boxShadow: '0 3px 8px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.25)',
            clipPath: 'polygon(2% 0%, 98% 0%, 100% 25%, 97% 50%, 100% 75%, 98% 100%, 2% 100%, 0% 75%, 3% 50%, 0% 25%)',
          }}
        />
      )}

      {item.type === 'photo' && (
        <div
          style={{
            background: '#fcfbf8',
            padding: '11px 11px 16px',
            borderRadius: 4,
            border: '1px solid rgba(0,0,0,0.08)',
            boxShadow: '0 16px 34px rgba(0,0,0,0.38)',
            color: '#222',
            position: 'relative',
          }}
        >
          {/* Decorative corner tape accent */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: -9,
              left: '50%',
              transform: 'translateX(-50%) rotate(-2deg)',
              width: 56,
              height: 16,
              background: 'rgba(251, 191, 36, 0.55)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.18)',
            }}
          />
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={item.caption || 'Memory'}
              draggable={false}
              style={{
                width: '100%',
                height: width * 0.82,
                objectFit: 'cover',
                borderRadius: 2,
                display: 'block',
              }}
            />
          ) : (
            <div style={{ width: '100%', height: width * 0.82, background: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: '#6b7280' }}>
              {photoMissing ? 'Photo unavailable' : 'Loading...'}
            </div>
          )}
          <input
            type="text"
            className="font-handwritten"
            value={item.caption || ''}
            placeholder="Write a caption..."
            onChange={(e) => onChange(item.id, { caption: e.target.value })}
            style={{
              width: '100%',
              marginTop: 8,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: '#27272a',
              fontSize: '1.05rem',
              textAlign: 'center',
            }}
          />
        </div>
      )}
    </div>
  );
}
