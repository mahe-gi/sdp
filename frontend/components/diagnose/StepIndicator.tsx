import React from 'react';

interface StepIndicatorProps {
  current: number;
  total: number;
}

export default function StepIndicator({ current, total }: StepIndicatorProps) {
  const progress = Math.round((current / total) * 100);

  return (
    <div
      aria-label={`Step ${current} of ${total}`}
      style={{ marginBottom: 24 }}
    >
      {/* Step text */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: 8,
          fontSize: 13,
          color: '#666',
        }}
      >
        <span>Step {current} of {total}</span>
        <span>{progress}%</span>
      </div>

      {/* Progress bar */}
      <div
        style={{
          height: 6,
          background: '#e0e0e0',
          borderRadius: 3,
          overflow: 'hidden',
        }}
        role="progressbar"
        aria-valuenow={current}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-label={`Progress: step ${current} of ${total}`}
      >
        <div
          style={{
            height: '100%',
            width: `${progress}%`,
            background: '#0070f3',
            borderRadius: 3,
            transition: 'width 0.3s ease',
          }}
        />
      </div>

      {/* Dot indicators */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          marginTop: 10,
          justifyContent: 'center',
        }}
        aria-hidden="true"
      >
        {Array.from({ length: total }, (_, i) => (
          <div
            key={i}
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: i < current ? '#0070f3' : '#d0d0d0',
              transition: 'background 0.2s ease',
            }}
          />
        ))}
      </div>
    </div>
  );
}
