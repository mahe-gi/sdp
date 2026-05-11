import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { AlertCircle, BarChart2, ChevronRight, Plus, Stethoscope } from 'lucide-react';
import { api } from '../lib/api';
import type { HistoryListItem } from '../lib/types';
import { getConfidenceTier } from '../lib/featureExplanations';
import AppLayout from '../components/layout/AppLayout';

function toTitleCase(str: string) {
  return str.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return iso; }
}

function SkeletonCard() {
  return (
    <div style={{ background: '#fff', borderRadius: 14, padding: '18px 20px', border: '1px solid var(--color-border)', marginBottom: 10 }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <div className="skeleton" style={{ width: 44, height: 44, borderRadius: 10, flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div className="skeleton" style={{ height: 14, marginBottom: 8, width: '55%' }} />
          <div className="skeleton" style={{ height: 11, width: '38%' }} />
        </div>
        <div className="skeleton" style={{ width: 52, height: 22, borderRadius: 20 }} />
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const router = useRouter();
  const [records, setRecords] = useState<HistoryListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!localStorage.getItem('access_token')) { router.replace('/'); return; }
    api.getHistory()
      .then(setRecords)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Failed to load history.'))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <AppLayout maxWidth={680}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 28, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 4, letterSpacing: '-0.3px' }}>
            Diagnosis History
          </h1>
          <p style={{ fontSize: 14, color: 'var(--color-text-muted)' }}>Your past assessments</p>
        </div>
        <button
          onClick={() => router.push('/diagnose')}
          style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))', color: '#fff', border: 'none', borderRadius: 10, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}
        >
          <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
          New Diagnosis
        </button>
      </div>

      {/* Error */}
      {error && (
        <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--color-error)', background: 'var(--color-error-bg)', border: '1px solid var(--color-error-border)', padding: '12px 16px', borderRadius: 10, marginBottom: 16, fontSize: 14 }}>
          <AlertCircle size={15} strokeWidth={2} aria-hidden="true" style={{ flexShrink: 0 }} />
          {error}
        </div>
      )}

      {/* Skeleton */}
      {loading && [1, 2, 3].map((i) => <SkeletonCard key={i} />)}

      {/* Empty state */}
      {!loading && !error && records.length === 0 && (
        <div style={{ background: '#fff', borderRadius: 18, padding: '52px 24px', textAlign: 'center', border: '1px solid var(--color-border)' }}>
          <div style={{ width: 60, height: 60, borderRadius: 16, background: 'var(--color-primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: 'var(--color-primary)' }} aria-hidden="true">
            <Stethoscope size={26} strokeWidth={1.5} />
          </div>
          <p style={{ fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 6, fontSize: 16 }}>No diagnoses yet</p>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 14, marginBottom: 24 }}>Run your first assessment to see results here.</p>
          <button
            onClick={() => router.push('/diagnose')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))', color: '#fff', border: 'none', borderRadius: 12, padding: '11px 24px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
          >
            <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
            Start First Diagnosis
          </button>
        </div>
      )}

      {/* Record list */}
      {!loading && !error && records.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {records.map((record) => {
            const tier = getConfidenceTier(record.confidence);
            const pct = (record.confidence * 100).toFixed(1);
            return (
              <button
                key={record.id}
                onClick={() => router.push(`/history/${record.id}`)}
                aria-label={`View diagnosis: ${toTitleCase(record.prediction)}, ${pct}% confidence`}
                style={{
                  width: '100%', background: '#fff', border: '1px solid var(--color-border)',
                  borderRadius: 14, padding: '16px 18px', cursor: 'pointer', textAlign: 'left',
                  transition: 'box-shadow 0.15s, border-color 0.15s, transform 0.15s',
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget;
                  el.style.boxShadow = 'var(--shadow-card-hover)';
                  el.style.borderColor = 'var(--color-primary-light)';
                  el.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget;
                  el.style.boxShadow = 'none';
                  el.style.borderColor = 'var(--color-border)';
                  el.style.transform = 'none';
                }}
              >
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <div style={{ width: 44, height: 44, borderRadius: 10, flexShrink: 0, background: tier.bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center', color: tier.color }} aria-hidden="true">
                    <Stethoscope size={18} strokeWidth={1.5} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: 14, marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {toTitleCase(record.prediction)}
                    </p>
                    <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                      Age {record.age} · {formatDate(record.created_at)}
                    </p>
                  </div>

                  <div style={{ flexShrink: 0, textAlign: 'right' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: tier.bgColor, color: tier.color, padding: '3px 9px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                      <BarChart2 size={10} strokeWidth={2} aria-hidden="true" />
                      {pct}%
                    </span>
                    <p style={{ fontSize: 11, color: 'var(--color-text-muted)', margin: '3px 0 0' }}>
                      {tier.tier === 'high' ? 'High' : tier.tier === 'medium' ? 'Moderate' : 'Low'}
                    </p>
                  </div>

                  <ChevronRight size={15} strokeWidth={2} aria-hidden="true" style={{ color: 'var(--color-text-disabled)', flexShrink: 0 }} />
                </div>

                <div style={{ height: 3, background: 'var(--color-border-light)', borderRadius: 2, marginTop: 12, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: tier.tier === 'high' ? '#22c55e' : tier.tier === 'medium' ? '#f59e0b' : '#f97316', borderRadius: 2, transition: 'width 0.5s ease' }} />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
