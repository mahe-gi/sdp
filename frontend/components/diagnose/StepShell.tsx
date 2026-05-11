import React from 'react';
import StepIndicator from './StepIndicator';

interface StepShellProps {
  stepIndex: number;
  totalSteps: number;
  imageObjectUrl: string | null;
  liveMessage: string;
  children: React.ReactNode;
}

export default function StepShell({
  stepIndex,
  totalSteps,
  imageObjectUrl,
  liveMessage,
  children,
}: StepShellProps) {
  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      {/* Step indicator */}
      <StepIndicator current={stepIndex + 1} total={totalSteps} />

      {/* Image thumbnail — shown after image upload step */}
      {imageObjectUrl && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            marginBottom: 20,
            padding: '10px 14px',
            background: '#f0f4ff',
            borderRadius: 8,
            border: '1px solid #c7d7f9',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageObjectUrl}
            alt="Uploaded skin condition"
            style={{
              width: 48,
              height: 48,
              objectFit: 'cover',
              borderRadius: 6,
              border: '1px solid #c7d7f9',
            }}
          />
          <span style={{ fontSize: 13, color: '#555' }}>
            Your uploaded photo
          </span>
        </div>
      )}

      {/* Screen-reader live region for step transitions */}
      <div
        aria-live="polite"
        aria-atomic="true"
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clip: 'rect(0,0,0,0)',
          whiteSpace: 'nowrap',
        }}
      >
        {liveMessage}
      </div>

      {/* Step content */}
      {children}
    </div>
  );
}
