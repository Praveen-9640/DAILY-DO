import React, { useMemo } from 'react';

export default function AmbientUniverse() {
  const stars = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        top: `${(i * 37 + 11) % 92}%`,
        left: `${(i * 53 + 7) % 95}%`,
        size: (i % 3) + 2,
        delay: `${(i % 7) * 0.6}s`,
        duration: `${3.5 + (i % 4)}s`,
      })),
    []
  );

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
        overflow: 'hidden',
      }}
    >
      {/* Subtle Crescent Moon */}
      <svg
        viewBox="0 0 120 120"
        className="animate-float-slow"
        style={{
          position: 'absolute',
          top: '5%',
          right: '6%',
          width: 96,
          height: 96,
          opacity: 0.22,
          filter: 'drop-shadow(0 0 18px var(--accent-primary))',
        }}
      >
        <path
          d="M72 16A36 36 0 1 0 98 78 29 29 0 0 1 72 16Z"
          fill="var(--star-color)"
        />
      </svg>

      {/* Soft Drifting Cloud */}
      <svg
        viewBox="0 0 220 90"
        className="animate-float-slow"
        style={{
          position: 'absolute',
          bottom: '8%',
          left: '4%',
          width: 210,
          opacity: 0.08,
          animationDelay: '1.8s',
        }}
      >
        <path
          d="M42 72h136a22 22 0 0 0 3-43.8A34 34 0 0 0 116 18a28 28 0 0 0-51 12A22 22 0 0 0 42 72Z"
          fill="var(--text-primary)"
        />
      </svg>

      {/* Twinkling Stars & Particles */}
      {stars.map((s) => (
        <span
          key={s.id}
          className="animate-twinkle"
          style={{
            position: 'absolute',
            top: s.top,
            left: s.left,
            width: s.size,
            height: s.size,
            borderRadius: '50%',
            backgroundColor: s.id % 4 === 0 ? 'var(--star-color)' : 'var(--particle-color)',
            boxShadow: `0 0 ${s.size * 3}px var(--particle-color)`,
            animationDelay: s.delay,
            animationDuration: s.duration,
          }}
        />
      ))}
    </div>
  );
}
