import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart2,
  ChevronDown,
  Plus,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { HistoryRecord } from '../../lib/types';
import { FEATURE_LABELS, NEXT_STEPS, getConfidenceTier } from '../../lib/featureExplanations';
import { DISEASE_DESCRIPTIONS } from '../../lib/diseaseDescriptions';
import AppLayout from '../../components/layout/AppLayout';

function toTitleCase(str: string) {
  return str.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
function formatDate(iso: string) {
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
}
function getTopFactors(fi: Record<string, number>) {
  return Object.entries(fi).sort(([, a], [, b]) => b - a).slice(0, 4).map(([k, v]) => ({
    label: FEATURE_LABELS[k] ?? k.replace(/_/g, ' '),
    pct: Math.round(v * 100),
  }));
}

function SkeletonLayout() {
  return (
    <AppLayout maxWidth={640}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {[1, 2, 3].map((i) => (
          <div key={i} style={{ background: '#fff', borderRadius: 14, padding: 24, border: '1px solid var(--color-border)' }}>
            <div className="skeleton" style={{ height: 18, marginBottom: 12, width: '45%' }} />
            <div className="skeleton" style={{ height: 13, width: '75%' }} />
          </div>
        ))}
      </div>
    </AppLayout>
  );
}

export default function HistoryDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const [record, setRecord] = useState<HistoryRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!localStorage.getItem('access_token')) { router.replace('/'); return; }
    if (!id || typeof id !== 'string') return;
    api.getHistoryRecord(id)
      .then(setRecord)
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Failed to load record.';
        setError(
          msg.includes('403') || msg.toLowerCase().includes('forbidden') ? 'You do not have permission to view this record.'
          : msg.includes('404') || msg.toLowerCase().includes('not found') ? 'Record not found.'
          : msg
        );
      })
      .finally(() => setLoading(false));
  }, [router, id]);

  if (loading) return <SkeletonLayout />;

  if (error) {
    return (
      <AppLayout maxWidth={480}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', gap: 16 }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--color-error-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-error)' }}>
            <AlertTriangle size={24} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p style={{ color: 'var(--color-error)', fontSize: 15 }}>{error}</p>
          <button
            onClick={() => router.push('/history')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))', color: '#fff', border: 'none', borderRadius: 12, padding: '11px 22px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
          >
            <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
            Back to History
          </button>
        </div>
      </AppLayout>
    );
  }

  if (!record) return null;

  const tier = getConfidenceTier(record.confidence);
  const primaryLabel = toTitleCase(record.prediction);
  const descKey = record.prediction.toLowerCase();
  const description = DISEASE_DESCRIPTIONS[descKey];
  const nextSteps = NEXT_STEPS[descKey] ?? [];
  const topFactors = getTopFactors(record.feature_importance);
  const sortedFeatures = Object.entries(record.feature_importance).sort(([, a], [, b]) => b - a).slice(0, 10);
  const maxImportance = sortedFeatures[0]?.[1] ?? 1;

  return (
    <AppLayout maxWidth={640}>
      {/* Back link */}
      <button
        onClick={() => router.push('/history')}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: 14, fontWeight: 600, cursor: 'pointer', padding: 0, marginBottom: 20 }}
      >
        <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
        Back to History
      </button>

      {/* Primary card */}
      <div style={card}>
        <p style={eyebrow}>Past Assessment</p>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 10, letterSpacing: '-0.4px', lineHeight: 1.2 }}>
          {primaryLabel}
        </h1>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: tier.bgColor, color: tier.color, padding: '5px 12px', borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 14 }}>
          <BarChart2 size={13} strokeWidth={2} aria-hidden="true" />
          {(record.confidence * 100).toFixed(1)}% confidence
        </div>
        <div style={{ height: 6, background: 'var(--color-border-light)', borderRadius: 3, marginBottom: 10, overflow: 'hidden' }}
          role="progressbar" aria-valuenow={Math.round(record.confidence * 100)} aria-valuemin={0} aria-valuemax={100}
        >
          <div style={{ height: '100%', width: `${(record.confidence * 100).toFixed(1)}%`, background: tier.tier === 'high' ? '#22c55e' : tier.tier === 'medium' ? '#f59e0b' : '#f97316', borderRadius: 3 }} />
        </div>
        <p style={{ fontSize: 13, color: tier.color, marginBottom: 14, fontStyle: 'italic' }}>{tier.message}</p>
        {description && <p style={{ fontSize: 15, color: 'var(--color-text-secondary)', lineHeight: 1.75, marginBottom: 12 }}>{description}</p>}
        <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Recorded: {formatDate(record.created_at)}</p>
      </div>

      {/* Why this result */}
      <div style={card}>
        <h2 style={cardTitle}>Why this result?</h2>
        <p style={cardSubtitle}>Top factors that influenced this diagnosis</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {topFactors.map((f, i) => (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span style={{ fontSize: 14, color: 'var(--color-text-secondary)' }}>{f.label}</span>
                <span style={{ fontSize: 13, color: 'var(--color-primary)', fontWeight: 600 }}>{f.pct}%</span>
              </div>
              <div style={{ height: 5, background: 'var(--color-border-light)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${f.pct}%`, background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))', borderRadius: 3 }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Other possibilities */}
      <div style={card}>
        <h2 style={cardTitle}>Other possibilities</h2>
        <ol style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {record.top_3.map((entry, idx) => {
            const pct = (entry.confidence * 100).toFixed(1);
            return (
              <li key={entry.disease} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: idx < record.top_3.length - 1 ? '1px solid var(--color-border-light)' : 'none' }}>
                <span style={{ fontSize: 14, color: idx === 0 ? 'var(--color-primary-dark)' : 'var(--color-text-secondary)', fontWeight: idx === 0 ? 600 : 400 }}>
                  {idx + 1}. {toTitleCase(entry.disease)}
                </span>
                <span style={{ fontSize: 12, fontWeight: 600, color: idx === 0 ? 'var(--color-primary-dark)' : 'var(--color-text-muted)', background: idx === 0 ? 'var(--color-primary-light)' : 'var(--color-border-light)', padding: '3px 10px', borderRadius: 20 }}>
                  {pct}%
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Next steps */}
      {nextSteps.length > 0 && (
        <div style={card}>
          <h2 style={cardTitle}>What to do next</h2>
          <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {nextSteps.map((step, i) => (
              <li key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span style={{ flexShrink: 0, width: 22, height: 22, borderRadius: '50%', background: 'var(--color-primary-light)', color: 'var(--color-primary)', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {i + 1}
                </span>
                <span style={{ fontSize: 14, color: 'var(--color-text-secondary)', lineHeight: 1.65 }}>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Disclaimer */}
      <div role="note" style={{ display: 'flex', gap: 12, padding: '14px 16px', background: 'var(--color-warning-bg)', border: '1px solid var(--color-warning-border)', borderRadius: 12, marginBottom: 16 }}>
        <AlertTriangle size={16} strokeWidth={2} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2, color: 'var(--color-warning)' }} />
        <p style={{ margin: 0, fontSize: 13, color: '#92400e', lineHeight: 1.6 }}>
          <strong>This is not a medical diagnosis.</strong> Please consult a qualified dermatologist for professional evaluation and treatment.
        </p>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
        <button onClick={() => router.push('/diagnose')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flex: 1, padding: '12px 20px', background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))', color: '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
          <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
          New Diagnosis
        </button>
        <button onClick={() => router.push('/history')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flex: 1, padding: '12px 20px', background: '#fff', color: 'var(--color-primary)', border: '1.5px solid var(--color-primary-light)', borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
          <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
          All History
        </button>
      </div>

      {/* Technical details */}
      <div style={{ background: '#fff', borderRadius: 14, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          aria-expanded={showDetails}
          style={{ width: '100%', padding: '14px 18px', background: 'none', border: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--color-text-muted)' }}
        >
          <span>Technical details</span>
          <ChevronDown size={15} strokeWidth={2} aria-hidden="true" style={{ transition: 'transform 0.2s', transform: showDetails ? 'rotate(180deg)' : 'none' }} />
        </button>
        {showDetails && (
          <div style={{ padding: '0 18px 18px', borderTop: '1px solid var(--color-border-light)' }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', margin: '14px 0 10px' }}>
              Top 10 Feature Importances
            </p>
            <ol style={{ listStyle: 'none', padding: 0, margin: '0 0 16px' }}>
              {sortedFeatures.map(([feature, importance], idx) => (
                <li key={feature} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{idx + 1}. {feature.replace(/_/g, ' ')}</span>
                    <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{(importance * 100).toFixed(2)}%</span>
                  </div>
                  <div style={{ height: 4, background: 'var(--color-border-light)', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${(importance / maxImportance) * 100}%`, background: '#a5b4fc', borderRadius: 2 }} />
                  </div>
                </li>
              ))}
            </ol>
            <div style={{ fontSize: 12, color: 'var(--color-text-muted)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div><strong style={{ color: 'var(--color-text-secondary)' }}>Algorithm:</strong> SVM Classifier</div>
              <div><strong style={{ color: 'var(--color-text-secondary)' }}>Date:</strong> {formatDate(record.created_at)}</div>
              <div><strong style={{ color: 'var(--color-text-secondary)' }}>Record ID:</strong> {record.id}</div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const card: React.CSSProperties = {
  background: '#fff', borderRadius: 16, padding: '24px',
  marginBottom: 12, border: '1px solid var(--color-border)',
  boxShadow: 'var(--shadow-card)',
};
const eyebrow: React.CSSProperties = {
  fontSize: 11, fontWeight: 700, color: 'var(--color-primary)',
  textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 10,
};
const cardTitle: React.CSSProperties = {
  fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 4,
};
const cardSubtitle: React.CSSProperties = {
  fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 16,
};
