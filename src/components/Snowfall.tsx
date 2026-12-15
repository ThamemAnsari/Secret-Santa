import React from 'react';

const FLAKES = [
  { left: '6%', size: 6, duration: '11s', delay: '0s' },
  { left: '15%', size: 8, duration: '14s', delay: '2s' },
  { left: '24%', size: 5, duration: '10s', delay: '4s' },
  { left: '33%', size: 7, duration: '13s', delay: '1s' },
  { left: '44%', size: 6, duration: '15s', delay: '3s' },
  { left: '53%', size: 9, duration: '12s', delay: '0.5s' },
  { left: '62%', size: 5, duration: '11s', delay: '5s' },
  { left: '71%', size: 7, duration: '14s', delay: '2.5s' },
  { left: '80%', size: 6, duration: '10s', delay: '1.5s' },
  { left: '90%', size: 8, duration: '13s', delay: '3.5s' },
];

export function Snowfall() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {FLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="snowflake absolute -top-4 rounded-full bg-red-200/70 dark:bg-stone-300/30"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              '--fall-duration': flake.duration,
              '--fall-delay': flake.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
