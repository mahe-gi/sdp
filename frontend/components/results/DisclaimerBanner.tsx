import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function DisclaimerBanner() {
  return (
    <div
      role="note"
      aria-label="Medical disclaimer"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        padding: '14px 18px',
        background: '#fffbeb',
        border: '1px solid #fde68a',
        borderRadius: 10,
        marginBottom: 24,
      }}
    >
      <AlertTriangle
        size={18}
        strokeWidth={2}
        aria-hidden="true"
        style={{ flexShrink: 0, marginTop: 1, color: '#b45309' }}
      />
      <p style={{ margin: 0, fontSize: 13, color: '#92400e', lineHeight: 1.6 }}>
        <strong>This result is not a medical diagnosis.</strong> Please consult a
        qualified dermatologist for a professional evaluation and treatment advice.
      </p>
    </div>
  );
}
