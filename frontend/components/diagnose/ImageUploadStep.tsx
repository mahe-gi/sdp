import React, { useRef, useState } from 'react';
import {
  Upload,
  ImageIcon,
  ArrowRight,
  X,
  AlertCircle,
  Sparkles,
  Loader2,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { validateImageFile } from '../../lib/imageValidation';
import { api } from '../../lib/api';
import type { ImageFeatureHints } from '../../lib/types';

interface ImageUploadStepProps {
  imageObjectUrl: string | null;
  imageFile: File | null;
  onImageChange: (objectUrl: string | null, file: File | null) => void;
  onNext: (hints?: ImageFeatureHints) => void;
}

type AnalysisState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; hints: ImageFeatureHints }
  | { status: 'error'; message: string };

export default function ImageUploadStep({
  imageObjectUrl,
  imageFile,
  onImageChange,
  onNext,
}: ImageUploadStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisState>({ status: 'idle' });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const result = validateImageFile(file);
    if (!result.ok) {
      setError(result.error);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setError('');
    setAnalysis({ status: 'idle' });
    if (imageObjectUrl) URL.revokeObjectURL(imageObjectUrl);
    onImageChange(URL.createObjectURL(file), file);
  }

  function handleRemove() {
    if (imageObjectUrl) URL.revokeObjectURL(imageObjectUrl);
    onImageChange(null, null);
    setError('');
    setAnalysis({ status: 'idle' });
    if (inputRef.current) inputRef.current.value = '';
  }

  async function handleAnalyse() {
    if (!imageFile) return;
    setAnalysis({ status: 'loading' });
    try {
      const hints = await api.analyseImage(imageFile);
      setAnalysis({ status: 'done', hints });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Image analysis failed.';
      setAnalysis({
        status: 'error',
        message: msg.includes('not configured')
          ? 'AI image analysis is not available right now.'
          : msg,
      });
    }
  }

  function handleContinue() {
    if (analysis.status === 'done') {
      onNext(analysis.hints);
    } else {
      onNext();
    }
  }

  const analysed = analysis.status === 'done';
  const analysing = analysis.status === 'loading';

  // Count how many features were detected (non-null, non-zero)
  const detectedCount =
    analysed
      ? Object.entries(analysis.hints)
          .filter(([k]) => k !== 'confidence' && k !== 'summary')
          .filter(([, v]) => v !== null && v !== 0).length
      : 0;

  return (
    <div>
      <h2
        id="step-heading"
        tabIndex={-1}
        style={{ fontSize: 22, fontWeight: 700, marginBottom: 8, color: '#1a1a2e' }}
      >
        Upload a Photo
      </h2>
      <p style={{ color: '#555', marginBottom: 24, lineHeight: 1.6 }}>
        Take or upload a photo of the affected skin area. Optionally let AI
        pre-fill your answers based on what it sees — you can review and
        change every answer before submitting.
      </p>

      {/* Upload area */}
      <label
        htmlFor="image-upload"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          padding: '32px 24px',
          border: `2px dashed ${error ? '#d32f2f' : analysed ? '#16a34a' : imageObjectUrl ? '#4f6ef7' : '#b0c4f8'}`,
          borderRadius: 12,
          background: analysed ? '#f0fdf4' : '#f7f9ff',
          cursor: 'pointer',
          marginBottom: 16,
          transition: 'border-color 0.2s, background 0.2s',
        }}
      >
        {imageObjectUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageObjectUrl}
              alt="Preview of uploaded skin condition"
              style={{
                maxWidth: '100%',
                maxHeight: 240,
                borderRadius: 8,
                objectFit: 'contain',
              }}
            />
            <span style={{ fontSize: 13, color: '#0070f3' }}>
              Click to change photo
            </span>
          </>
        ) : (
          <>
            <div
              aria-hidden="true"
              style={{
                width: 52,
                height: 52,
                borderRadius: 12,
                background: '#e8f0fe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#4f6ef7',
              }}
            >
              <ImageIcon size={24} strokeWidth={1.5} />
            </div>
            <span style={{ fontWeight: 600, color: '#333', fontSize: 15 }}>
              Upload a photo (optional)
            </span>
            <span style={{ fontSize: 13, color: '#888' }}>
              JPEG, PNG, or WebP · max 10 MB
            </span>
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 12,
                color: '#94a3b8',
                background: '#f1f5f9',
                padding: '4px 10px',
                borderRadius: 20,
                marginTop: 4,
              }}
            >
              <Upload size={11} strokeWidth={2} aria-hidden="true" />
              Photo is for your reference — not sent to the AI
            </span>
          </>
        )}
        <input
          ref={inputRef}
          id="image-upload"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          aria-label="Upload a photo of the skin condition"
          style={{ display: 'none' }}
        />
      </label>

      {/* Validation error */}
      {error && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: '#d32f2f',
            background: '#fdecea',
            padding: '10px 14px',
            borderRadius: 6,
            fontSize: 14,
            marginBottom: 16,
          }}
        >
          <AlertCircle size={15} strokeWidth={2} aria-hidden="true" style={{ flexShrink: 0 }} />
          {error}
        </div>
      )}

      {/* Remove button */}
      {imageObjectUrl && (
        <button
          type="button"
          onClick={handleRemove}
          aria-label="Remove uploaded photo"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            background: 'none',
            border: 'none',
            color: '#d32f2f',
            fontSize: 13,
            cursor: 'pointer',
            marginBottom: 16,
            padding: 0,
          }}
        >
          <X size={14} strokeWidth={2} aria-hidden="true" />
          Remove photo
        </button>
      )}

      {/* ── AI Analyse button ── */}
      {imageObjectUrl && !analysed && (
        <button
          type="button"
          onClick={handleAnalyse}
          disabled={analysing}
          aria-busy={analysing}
          aria-label={analysing ? 'Analysing image, please wait' : 'Analyse photo with AI'}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            width: '100%',
            padding: '12px 20px',
            marginBottom: 12,
            background: analysing
              ? '#e8f0fe'
              : 'linear-gradient(135deg, #4f6ef7, #7c3aed)',
            color: analysing ? '#4f6ef7' : '#fff',
            border: 'none',
            borderRadius: 10,
            fontSize: 15,
            fontWeight: 600,
            cursor: analysing ? 'not-allowed' : 'pointer',
            transition: 'opacity 0.15s',
          }}
        >
          {analysing ? (
            <>
              <Loader2
                size={16}
                strokeWidth={2}
                aria-hidden="true"
                style={{ animation: 'spin 0.8s linear infinite' }}
              />
              Analysing photo…
            </>
          ) : (
            <>
              <Sparkles size={16} strokeWidth={2} aria-hidden="true" />
              Analyse with AI
            </>
          )}
        </button>
      )}

      {/* Analysis error */}
      {analysis.status === 'error' && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: '#d32f2f',
            background: '#fdecea',
            padding: '10px 14px',
            borderRadius: 6,
            fontSize: 14,
            marginBottom: 16,
          }}
        >
          <AlertCircle size={15} strokeWidth={2} aria-hidden="true" style={{ flexShrink: 0 }} />
          {analysis.message}
        </div>
      )}

      {/* Analysis result summary */}
      {analysed && (
        <div
          role="status"
          aria-live="polite"
          style={{
            background: '#f0fdf4',
            border: '1.5px solid #86efac',
            borderRadius: 10,
            padding: '14px 16px',
            marginBottom: 16,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 8,
            }}
          >
            <CheckCircle2
              size={16}
              strokeWidth={2}
              aria-hidden="true"
              style={{ color: '#16a34a', flexShrink: 0 }}
            />
            <span style={{ fontWeight: 600, fontSize: 14, color: '#15803d' }}>
              AI detected {detectedCount} visible feature
              {detectedCount !== 1 ? 's' : ''}
              {analysis.hints.confidence > 0
                ? ` (${Math.round(analysis.hints.confidence * 100)}% confidence)`
                : ''}
            </span>
          </div>

          {analysis.hints.summary && (
            <p style={{ fontSize: 13, color: '#166534', margin: '0 0 10px', lineHeight: 1.5 }}>
              {analysis.hints.summary}
            </p>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 6,
              fontSize: 12,
              color: '#4b5563',
              background: '#fff',
              padding: '8px 10px',
              borderRadius: 6,
            }}
          >
            <Info size={12} strokeWidth={2} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
            Your answers have been pre-filled. You can review and change each
            one before submitting.
          </div>
        </div>
      )}

      {/* Navigation */}
      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        <button
          type="button"
          onClick={handleContinue}
          aria-label="Continue to next step"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '12px 28px',
            background: '#0070f3',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontSize: 15,
            fontWeight: 600,
            cursor: 'pointer',
            width: '100%',
          }}
        >
          {imageObjectUrl
            ? analysed
              ? 'Continue with AI hints'
              : 'Continue'
            : 'Skip & start questions'}
          <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
