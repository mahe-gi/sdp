/**
 * QuestionStep — kept for backward compatibility.
 * The new diagnose page uses inline rendering instead of this component,
 * but it's preserved so existing imports don't break.
 */
import React from 'react';
import type { Question, AnswerOption } from '../../lib/questionCatalogue';
import type { Answers } from '../../lib/featureMapper';
import AnswerButton from './AnswerButton';

export interface QuestionGroup {
  category: string;
  questions: Question[];
}

interface QuestionStepProps {
  group: QuestionGroup;
  answers: Answers;
  onAnswer: (featureKey: string, value: number) => void;
  onNext: () => void;
  onBack: () => void;
  isFirstStep: boolean;
}

export default function QuestionStep({
  group,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirstStep,
}: QuestionStepProps) {
  const allAnswered = group.questions.every((q: Question) => answers[q.featureKey] !== undefined);

  return (
    <div>
      <h2
        id="step-heading"
        tabIndex={-1}
        style={{ fontSize: 22, fontWeight: 700, marginBottom: 6, color: '#1a1a2e' }}
      >
        {group.category}
      </h2>
      <p style={{ color: '#666', marginBottom: 28, fontSize: 14 }}>
        Answer each question based on what you observe.
      </p>

      {group.questions.map((question: Question) => {
        const currentValue = answers[question.featureKey];

        return (
          <div
            key={question.id}
            style={{
              marginBottom: 28,
              padding: '20px 24px',
              background: '#fff',
              borderRadius: 10,
              boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
            }}
          >
            <p
              id={`question-label-${question.id}`}
              style={{ fontWeight: 600, fontSize: 16, marginBottom: 14, color: '#222' }}
            >
              {question.text}
            </p>

            {question.inputType === 'options' && question.options ? (
              <div
                role="group"
                aria-labelledby={`question-label-${question.id}`}
                style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}
              >
                {question.options.map((opt: AnswerOption) => (
                  <AnswerButton
                    key={opt.value}
                    label={opt.label}
                    value={opt.value}
                    selected={currentValue === opt.value}
                    onClick={(val) => onAnswer(question.featureKey, val)}
                    ariaLabel={`${question.text}: ${opt.label}`}
                  />
                ))}
              </div>
            ) : (
              <div>
                <input
                  id={`input-${question.id}`}
                  type="number"
                  min={question.min ?? 0}
                  max={question.max ?? 120}
                  value={currentValue !== undefined ? String(currentValue) : ''}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!isNaN(val)) onAnswer(question.featureKey, val);
                  }}
                  aria-label={question.text}
                  placeholder="Enter age"
                  style={{ padding: '10px 14px', border: '2px solid #d0d0d0', borderRadius: 8, fontSize: 16, width: 140 }}
                />
              </div>
            )}
          </div>
        );
      })}

      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        {!isFirstStep && (
          <button type="button" onClick={onBack} aria-label="Go back"
            style={{ padding: '12px 24px', background: '#fff', color: '#0070f3', border: '2px solid #0070f3', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer' }}>
            ← Back
          </button>
        )}
        <button type="button" onClick={onNext} disabled={!allAnswered} aria-label="Continue"
          style={{ padding: '12px 32px', background: allAnswered ? '#0070f3' : '#b0c4f8', color: '#fff', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 600, cursor: allAnswered ? 'pointer' : 'not-allowed' }}>
          Next →
        </button>
      </div>
    </div>
  );
}
