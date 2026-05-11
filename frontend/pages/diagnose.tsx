import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Loader2,
  Stethoscope,
} from 'lucide-react';
import { api } from '../lib/api';
import { mapAnswersToFeatureVector, type Answers } from '../lib/featureMapper';
import { getActiveQuestions, getAdaptiveProgressLabel } from '../lib/adaptiveEngine';
import type { AnswerOption } from '../lib/questionCatalogue';
import type { ImageFeatureHints } from '../lib/types';
import AppLayout from '../components/layout/AppLayout';
import ImageUploadStep from '../components/diagnose/ImageUploadStep';

// ─── Session persistence ──────────────────────────────────────────────────────
const DRAFT_KEY = 'dx_draft';
const IMAGE_KEY = 'dx_image_b64';

interface Draft { questionIndex: number; answers: Answers; }

function saveDraft(d: Draft) { try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch {} }
function loadDraft(): Draft | null { try { const r = sessionStorage.getItem(DRAFT_KEY); return r ? JSON.parse(r) : null; } catch { return null; } }
function clearDraft() { try { sessionStorage.removeItem(DRAFT_KEY); } catch {} }
function saveImageB64(b64: string) { try { sessionStorage.setItem(IMAGE_KEY, b64); } catch {} }
function loadImageB64(): string | null { try { return sessionStorage.getItem(IMAGE_KEY); } catch { return null; } }
function clearImage() { try { sessionStorage.removeItem(IMAGE_KEY); } catch {} }

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function DiagnosePage() {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [imageObjectUrl, setImageObjectUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [liveMsg, setLiveMsg] = useState('');

  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && !localStorage.getItem('access_token')) {
      router.replace('/');
    }
  }, [router]);

  useEffect(() => {
    const draft = loadDraft();
    if (draft && draft.questionIndex > 0) {
      setAnswers(draft.answers);
      setStepIndex(draft.questionIndex);
    }
    const b64 = loadImageB64();
    if (b64) setImageObjectUrl(b64);
  }, []);

  useEffect(() => {
    if (stepIndex > 0) saveDraft({ questionIndex: stepIndex, answers });
  }, [stepIndex, answers]);

  useEffect(() => { headingRef.current?.focus(); }, [stepIndex]);

  const activeQuestions = getActiveQuestions(answers);

  function goNext(hints?: ImageFeatureHints) {
    setError('');
    // Apply AI hints as pre-filled answers (only non-null values)
    if (hints) {
      const hintKeys: (keyof ImageFeatureHints)[] = [
        'erythema', 'scaling', 'definite_borders', 'polygonal_papules',
        'follicular_papules', 'itching', 'koebner_phenomenon',
        'oral_mucosal_involvement', 'knee_and_elbow_involvement', 'scalp_involvement',
      ];
      setAnswers((prev) => {
        const updated = { ...prev };
        for (const key of hintKeys) {
          const val = hints[key];
          if (val !== null && val !== undefined) {
            (updated as Record<string, number>)[key] = val as number;
          }
        }
        return updated;
      });
    }
    setStepIndex((i) => {
      const next = i + 1;
      setLiveMsg(next > activeQuestions.length ? 'Ready to run diagnosis' : `Question ${next} of ${activeQuestions.length}`);
      return next;
    });
  }

  function goBack() {
    setError('');
    setStepIndex((i) => {
      const prev = Math.max(0, i - 1);
      setLiveMsg(prev === 0 ? 'Photo upload step' : `Question ${prev} of ${activeQuestions.length}`);
      return prev;
    });
  }

  function handleAnswer(featureKey: string, value: number) {
    setAnswers((prev) => ({ ...prev, [featureKey]: value }));
  }

  // handleFileChange and removeImage are now handled inside ImageUploadStep.

  async function handleSubmit() {
    setLoading(true);
    setError('');
    const mapResult = mapAnswersToFeatureVector(answers);
    if (!mapResult.ok) { setError(mapResult.message); setLoading(false); return; }
    try {
      const result = await api.predict(mapResult.vector);
      clearDraft();
      sessionStorage.setItem('lastResult', JSON.stringify(result));
      router.push('/results');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Prediction failed.';
      setError(
        msg.includes('503') || msg.toLowerCase().includes('service') ? 'Service temporarily unavailable — please try again in a moment.'
        : msg.includes('422') ? 'There was a problem with your answers. Please go back and check them.'
        : msg
      );
      setLoading(false);
    }
  }

  const isImageStep = stepIndex === 0;
  const isConfirmStep = stepIndex === activeQuestions.length + 1;
  const isQuestionStep = !isImageStep && !isConfirmStep;
  const questionIndex = stepIndex - 1;
  const currentQuestion = isQuestionStep ? activeQuestions[questionIndex] : null;
  const currentAnswer = currentQuestion ? answers[currentQuestion.featureKey] : undefined;
  const progressPct = isConfirmStep ? 100 : Math.round((stepIndex / (activeQuestions.length + 1)) * 100);
  const progressLabel = isQuestionStep ? getAdaptiveProgressLabel(questionIndex, activeQuestions) : '';

  return (
    <AppLayout maxWidth={600}>
      {/* Progress bar — sits just below the global navbar */}
      <div style={{ position: 'fixed', top: 'var(--nav-height)', left: 0, right: 0, zIndex: 40, height: 3, background: 'var(--color-border)' }}>
        <div style={{ height: '100%', width: `${progressPct}%`, background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))', transition: 'width 0.4s ease' }} />
      </div>

      <div aria-live="polite" aria-atomic="true" className="sr-only">{liveMsg}</div>

      {/* Progress label */}
      {(isQuestionStep || isConfirmStep) && (
        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-primary)', textAlign: 'center', letterSpacing: '0.4px', textTransform: 'uppercase', marginBottom: 20 }}>
          {isConfirmStep ? 'All done — ready to analyse' : progressLabel}
        </p>
      )}

      {/* ── IMAGE STEP ── */}
      {isImageStep && (
        <div style={cardStyle}>
          <h1 ref={headingRef} tabIndex={-1} style={h1Style}>
            Let&apos;s check your skin condition
          </h1>
          <ImageUploadStep
            imageObjectUrl={imageObjectUrl}
            imageFile={imageFile}
            onImageChange={(url, file) => {
              setImageObjectUrl(url);
              setImageFile(file);
              if (url) {
                // persist b64 for session restore
                if (file) {
                  fileToBase64(file).then(saveImageB64).catch(() => {});
                }
              } else {
                clearImage();
              }
            }}
            onNext={goNext}
          />
        </div>
      )}

      {/* ── QUESTION STEP ── */}
      {isQuestionStep && currentQuestion && (
        <div>
          {imageObjectUrl && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, padding: '8px 12px', background: 'var(--color-primary-light)', borderRadius: 10, border: '1px solid #c7d2fe' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageObjectUrl} alt="" style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6 }} />
              <span style={{ fontSize: 12, color: 'var(--color-primary-dark)', fontWeight: 500 }}>Your uploaded photo</span>
            </div>
          )}

          <div style={cardStyle}>
            <h2 ref={headingRef} tabIndex={-1} style={{ ...h2Style, marginBottom: 8 }}>
              {currentQuestion.text}
            </h2>

            {currentQuestion.helper && (
              <p style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 20, lineHeight: 1.6 }}>
                <Info size={13} strokeWidth={2} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                {currentQuestion.helper}
              </p>
            )}

            {currentQuestion.inputType === 'options' && currentQuestion.options && (
              <div role="group" aria-label={currentQuestion.text} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {currentQuestion.options.map((opt: AnswerOption) => {
                  const selected = currentAnswer === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      aria-label={`${currentQuestion.text}: ${opt.label}`}
                      onClick={() => { handleAnswer(currentQuestion.featureKey, opt.value); setTimeout(goNext, 240); }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '13px 16px',
                        border: `2px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                        borderRadius: 12,
                        background: selected ? 'var(--color-primary-light)' : '#fff',
                        color: selected ? 'var(--color-primary-dark)' : 'var(--color-text-secondary)',
                        fontWeight: selected ? 600 : 400,
                        fontSize: 15, cursor: 'pointer', textAlign: 'left',
                        transition: 'all 0.15s ease', width: '100%',
                      }}
                    >
                      <span style={{ flex: 1 }}>{opt.label}</span>
                      {selected && <Check size={15} strokeWidth={2.5} aria-hidden="true" style={{ color: 'var(--color-primary)', flexShrink: 0 }} />}
                    </button>
                  );
                })}
              </div>
            )}

            {currentQuestion.inputType === 'number' && (
              <input
                id={`input-${currentQuestion.id}`}
                type="number"
                min={currentQuestion.min ?? 0}
                max={currentQuestion.max ?? 120}
                value={currentAnswer !== undefined ? String(currentAnswer) : ''}
                onChange={(e) => { const val = parseInt(e.target.value, 10); if (!isNaN(val)) handleAnswer(currentQuestion.featureKey, val); }}
                aria-label={currentQuestion.text}
                placeholder="e.g. 35"
                style={{ padding: '14px 18px', border: '2px solid var(--color-border)', borderRadius: 12, fontSize: 20, width: '100%', maxWidth: 180, outline: 'none', fontWeight: 600, color: 'var(--color-text-primary)', transition: 'border-color 0.15s', fontFamily: 'inherit' }}
                onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--color-primary)'; }}
                onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)'; }}
              />
            )}
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={goBack} aria-label="Go back" style={secondaryBtnStyle}>
              <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
              Back
            </button>
            {currentQuestion.inputType === 'number' && (
              <button
                type="button" onClick={() => goNext()}
                disabled={currentAnswer === undefined}
                aria-label="Continue"
                style={{ ...primaryBtnStyle, flex: 1, opacity: currentAnswer === undefined ? 0.45 : 1, cursor: currentAnswer === undefined ? 'not-allowed' : 'pointer' }}
              >
                Continue
                <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── CONFIRM STEP ── */}
      {isConfirmStep && (
        <div style={cardStyle}>
          <h2 ref={headingRef} tabIndex={-1} style={h2Style}>
            Ready to analyse
          </h2>
          <p style={subtextStyle}>
            You&apos;ve answered {activeQuestions.length} questions. Our AI model will compare your symptom pattern against known dermatology cases.
          </p>

          <div style={{ background: 'var(--color-border-light)', borderRadius: 12, padding: 16, marginBottom: 20 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 12 }}>
              Your answers
            </p>
            {activeQuestions.map((q) => {
              const val = answers[q.featureKey];
              if (val === undefined) return null;
              const label = q.inputType === 'options' ? q.options?.find((o) => o.value === val)?.label ?? String(val) : String(val);
              return (
                <div key={q.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, fontSize: 13, padding: '6px 0', borderBottom: '1px solid var(--color-border)' }}>
                  <span style={{ color: 'var(--color-text-secondary)', flex: 1 }}>{q.text}</span>
                  <span style={{ fontWeight: 600, color: 'var(--color-text-primary)', flexShrink: 0 }}>{label}</span>
                </div>
              );
            })}
          </div>

          {error && (
            <div role="alert" style={{ ...errorStyle, marginBottom: 16 }}>
              <AlertCircle size={15} strokeWidth={2} aria-hidden="true" style={{ flexShrink: 0 }} />
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={goBack} disabled={loading} style={{ ...secondaryBtnStyle, opacity: loading ? 0.5 : 1 }}>
              <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
              Back
            </button>
            <button
              type="button" onClick={handleSubmit}
              disabled={loading} aria-busy={loading}
              aria-label={loading ? 'Running diagnosis, please wait' : 'Run diagnosis'}
              style={{ ...primaryBtnStyle, flex: 1, opacity: loading ? 0.85 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              {loading ? (
                <><Loader2 size={16} strokeWidth={2} aria-hidden="true" style={{ animation: 'spin 0.8s linear infinite' }} />Analysing…</>
              ) : (
                <><Stethoscope size={16} strokeWidth={2} aria-hidden="true" />Run Diagnosis</>
              )}
            </button>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </AppLayout>
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const cardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 18,
  padding: '28px 24px',
  boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
  marginBottom: 16,
};

const h1Style: React.CSSProperties = {
  fontSize: 24, fontWeight: 700, color: 'var(--color-text-primary)',
  marginBottom: 10, outline: 'none', lineHeight: 1.3,
  letterSpacing: '-0.3px',
};

const h2Style: React.CSSProperties = {
  fontSize: 20, fontWeight: 700, color: 'var(--color-text-primary)',
  marginBottom: 8, outline: 'none', lineHeight: 1.4,
  letterSpacing: '-0.2px',
};

const subtextStyle: React.CSSProperties = {
  color: 'var(--color-text-secondary)', lineHeight: 1.7, fontSize: 15, marginBottom: 24,
};

const errorStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 8,
  color: 'var(--color-error)', background: 'var(--color-error-bg)',
  padding: '10px 14px', borderRadius: 8, fontSize: 14, marginBottom: 12,
};

const primaryBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  padding: '13px 24px',
  background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))',
  color: '#fff', border: 'none', borderRadius: 12,
  fontSize: 15, fontWeight: 600, cursor: 'pointer', width: '100%',
  transition: 'opacity 0.15s',
};

const secondaryBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '13px 20px',
  background: '#fff', color: 'var(--color-primary)',
  border: '1.5px solid var(--color-primary-light)',
  borderRadius: 12, fontSize: 15, fontWeight: 600,
  cursor: 'pointer', flexShrink: 0,
  transition: 'border-color 0.15s',
};
