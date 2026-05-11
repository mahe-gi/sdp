import React from 'react';
import { useRouter } from 'next/router';
import type { PredictionResult } from '../../lib/types';
import { formatConfidence } from '../../lib/formatConfidence';
import DisclaimerBanner from './DisclaimerBanner';
import DiseaseDescription from './DiseaseDescription';

interface FriendlyResultsViewProps {
  result: PredictionResult;
}

function toTitleCase(str: string): string {
  return str
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function FriendlyResultsView({ result }: FriendlyResultsViewProps) {
  const router = useRouter();
  const primaryLabel = toTitleCase(result.prediction);

  function handleNewDiagnosis() {
    sessionStorage.removeItem('lastResult');
    router.push('/diagnose');
  }

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 12,
        boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        padding: '28px 32px',
        marginBottom: 28,
      }}
    >
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: '#0070f3', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
          AI Assessment
        </p>
        <h2 style={{ fontSize: 28, fontWeight: 800, color: '#1a1a2e', margin: 0 }}>
          {primaryLabel}
        </h2>
        <p style={{ fontSize: 16, color: '#555', marginTop: 6 }}>
          {formatConfidence(result.confidence)}
        </p>
      </div>

      {/* Confidence bar */}
      <div
        style={{ height: 8, background: '#e8ecf4', borderRadius: 4, marginBottom: 20, overflow: 'hidden' }}
        role="progressbar"
        aria-valuenow={Math.round(result.confidence * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Confidence: ${formatConfidence(result.confidence)}`}
      >
        <div
          style={{
            height: '100%',
            width: `${(result.confidence * 100).toFixed(1)}%`,
            background: 'linear-gradient(90deg, #0070f3, #00c6ff)',
            borderRadius: 4,
            transition: 'width 0.5s ease',
          }}
        />
      </div>

      {/* Plain-language description */}
      <div style={{ marginBottom: 24 }}>
        <DiseaseDescription diseaseLabel={result.prediction} />
      </div>

      {/* Top-3 differential */}
      <div style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>
          Other Possibilities
        </h3>
        <ol style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {result.top_3.map((entry, idx) => (
            <li
              key={entry.disease}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 0',
                borderBottom: idx < result.top_3.length - 1 ? '1px solid #f0f0f0' : 'none',
              }}
            >
              <span style={{ fontWeight: idx === 0 ? 600 : 400, color: '#333', fontSize: 15 }}>
                {idx + 1}. {toTitleCase(entry.disease)}
              </span>
              <span
                style={{
                  fontSize: 13,
                  color: idx === 0 ? '#0070f3' : '#888',
                  fontWeight: idx === 0 ? 600 : 400,
                }}
              >
                {formatConfidence(entry.confidence)}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {/* Disclaimer */}
      <DisclaimerBanner />

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={handleNewDiagnosis}
          aria-label="Start a new diagnosis"
          style={{
            padding: '11px 24px',
            background: '#0070f3',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontSize: 15,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Start New Diagnosis
        </button>
        <button
          type="button"
          onClick={() => router.push('/history')}
          aria-label="View diagnosis history"
          style={{
            padding: '11px 24px',
            background: '#fff',
            color: '#0070f3',
            border: '2px solid #0070f3',
            borderRadius: 8,
            fontSize: 15,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          View History
        </button>
      </div>
    </div>
  );
}
