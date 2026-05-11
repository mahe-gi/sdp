import React from 'react';
import { ArrowLeft, Stethoscope, Loader2, Info } from 'lucide-react';

interface ConfirmStepProps {
  loading: boolean;
  error: string;
  onSubmit: () => void;
  onBack: () => void;
}

export default function ConfirmStep({
  loading,
  error,
  onSubmit,
  onBack,
}: ConfirmStepProps) {
  return (
    <div>
      <h2
        id="step-heading"
        tabIndex={-1}
        style={{ fontSize: 22, fontWeight: 700, marginBottom: 8, color: '#1a1a2e' }}
      >
        Ready to Diagnose
      </h2>
      <p style={{ color: '#555', marginBottom: 28, lineHeight: 1.6 }}>
        You've answered all the questions. Click <strong>Run Diagnosis</strong> to
        get your result — it only takes a moment.
      </p>

      {/* Summary card */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12,
          padding: '16px 20px',
          background: '#f0f4ff',
          borderRadius: 10,
          border: '1px solid #c7d7f9',
          marginBottom: 28,
        }}
      >
        <Info
          size={16}
          strokeWidth={2}
          aria-hidden="true"
          style={{ flexShrink: 0, marginTop: 2, color: '#4f6ef7' }}
        />
        <p style={{ margin: 0, color: '#333', fontSize: 15 }}>
          Our AI model will analyse your answers and identify the most likely
          skin condition from your responses.
        </p>
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          style={{
            color: '#d32f2f',
            background: '#fdecea',
            padding: '12px 16px',
            borderRadius: 8,
            fontSize: 14,
            marginBottom: 20,
          }}
        >
          {error}
        </div>
      )}

      {/* Navigation */}
      <div style={{ display: 'flex', gap: 12 }}>
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          aria-label="Go back to previous step"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '12px 24px',
            background: '#fff',
            color: '#0070f3',
            border: '2px solid #0070f3',
            borderRadius: 8,
            fontSize: 15,
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1,
          }}
        >
          <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
          Back
        </button>

        <button
          type="button"
          onClick={onSubmit}
          disabled={loading}
          aria-busy={loading}
          aria-label={loading ? 'Running diagnosis, please wait' : 'Run diagnosis'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 32px',
            background: loading ? '#90caf9' : '#0070f3',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontSize: 16,
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? (
            <>
              <Loader2
                size={16}
                strokeWidth={2}
                aria-hidden="true"
                style={{ animation: 'spin 0.8s linear infinite' }}
              />
              Analysing...
            </>
          ) : (
            <>
              <Stethoscope size={16} strokeWidth={2} aria-hidden="true" />
              Run Diagnosis
            </>
          )}
        </button>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
