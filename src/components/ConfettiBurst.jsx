import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const COLORS = ['#8b5cf6', '#22d3ee', '#fde047', '#f472b6', '#34d399', '#fb923c'];

const pieces = Array.from({ length: 34 }, (_, i) => ({
  id: i,
  x: (((i * 73) % 100) / 100 - 0.5) * 460,
  y: -120 - (((i * 37) % 100) / 100) * 240,
  rotate: ((i * 89) % 540) - 270,
  color: COLORS[i % COLORS.length],
  size: 6 + (i % 5) * 2,
}));

export default function ConfettiBurst({ active }) {

  return (
    <AnimatePresence>
      {active && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '50%',
            top: '42%',
            pointerEvents: 'none',
            zIndex: 9999,
          }}
        >
          {pieces.map((p) => (
            <motion.div
              key={p.id}
              initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
              animate={{
                x: p.x,
                y: [0, p.y, p.y + 340],
                scale: [0, 1.15, 0.9],
                rotate: p.rotate,
                opacity: [1, 1, 0],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.7, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                width: p.size,
                height: p.size * 0.65,
                borderRadius: 2,
                backgroundColor: p.color,
              }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}
