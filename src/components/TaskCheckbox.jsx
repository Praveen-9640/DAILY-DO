import React from 'react';
import { motion } from 'framer-motion';

export default function TaskCheckbox({ checked, onChange, size = 22 }) {
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onChange}
      whileTap={{ scale: 0.85 }}
      whileHover={{ scale: 1.08 }}
      style={{
        width: size,
        height: size,
        minWidth: size,
        borderRadius: 7,
        border: checked ? '2px solid var(--accent-primary)' : '2px solid var(--border-strong)',
        background: checked ? 'var(--accent-gradient)' : 'transparent',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: checked ? 'var(--accent-glow)' : 'none',
        transition: 'border-color 0.2s ease, background 0.2s ease',
      }}
    >
      {checked && (
        <motion.svg
          width={size * 0.62}
          height={size * 0.62}
          viewBox="0 0 16 16"
          fill="none"
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 450, damping: 22 }}
        >
          <path
            d="M3 8.5L6.5 12L13 4.5"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.svg>
      )}
    </motion.button>
  );
}
