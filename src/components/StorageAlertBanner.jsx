import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { useUniverse } from '../context/UniverseContext';

export default function StorageAlertBanner() {
  const { storageError, dismissStorageError } = useUniverse();

  return (
    <AnimatePresence>
      {storageError && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          role="alert"
          style={{
            position: 'fixed',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 2000,
            maxWidth: 560,
            width: 'calc(100% - 32px)',
            padding: '14px 16px',
            borderRadius: 14,
            background: 'var(--bg-surface-solid)',
            border: '1.5px solid var(--danger)',
            boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
          }}
        >
          <AlertTriangle size={20} color="var(--danger)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <div className="font-display" style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--danger)' }}>
              {storageError.title}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              {storageError.message}
            </div>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={dismissStorageError}
            aria-label="Dismiss storage warning"
            style={{ padding: 4 }}
          >
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
