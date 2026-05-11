/**
 * Adaptive Question Engine
 *
 * Determines which questions to ask based on previous answers.
 * Goal: reduce from 12 to 5–7 questions by skipping clinically
 * irrelevant follow-ups.
 *
 * Rules are based on dermatological clinical reasoning:
 * - If no redness (erythema=0) AND no scaling (scaling=0), skip border/papule questions
 * - If no polygonal papules, skip follicular papules (both are papule subtypes)
 * - If no itching, skip koebner (koebner is itch/trauma-driven)
 * - Oral involvement only relevant if polygonal papules present (lichen planus marker)
 * - Age and family history always asked (high model weight)
 */

import type { Answers } from './featureMapper';
import { QUESTIONS, type Question } from './questionCatalogue';

/**
 * Given current answers, returns the ordered list of questions that
 * should be shown. Questions already answered are included so the
 * user can go back and change them.
 */
export function getActiveQuestions(answers: Answers): Question[] {
  const active: Question[] = [];

  for (const q of QUESTIONS) {
    if (shouldAsk(q.id, answers)) {
      active.push(q);
    }
  }

  return active;
}

/**
 * Returns true if a question should be shown given current answers.
 */
function shouldAsk(questionId: string, answers: Answers): boolean {
  const erythema = answers['erythema'] ?? -1;
  const scaling = answers['scaling'] ?? -1;
  const itching = answers['itching'] ?? -1;
  const polygonalPapules = answers['polygonal_papules'] ?? -1;

  switch (questionId) {
    // Always ask these core questions
    case 'erythema':
    case 'scaling':
    case 'itching':
    case 'age':
    case 'family_history':
      return true;

    // Only ask about border definition if there's visible redness or scaling
    case 'definite_borders':
      return erythema > 0 || scaling > 0;

    // Only ask about polygonal papules if there's redness (inflammatory marker)
    case 'polygonal_papules':
      return erythema > 0;

    // Only ask about follicular papules if polygonal papules were present
    case 'follicular_papules':
      return polygonalPapules > 0;

    // Only ask about koebner if there's itching (trauma-driven phenomenon)
    case 'koebner_phenomenon':
      return itching > 0;

    // Only ask about oral involvement if polygonal papules present (lichen planus)
    case 'oral_mucosal_involvement':
      return polygonalPapules > 0;

    // Always ask location questions if there's any visible sign
    case 'knee_and_elbow_involvement':
    case 'scalp_involvement':
      return erythema > 0 || scaling > 0;

    default:
      return true;
  }
}

/**
 * Returns the next unanswered question index in the active question list,
 * or null if all active questions are answered.
 */
export function getNextUnansweredIndex(
  activeQuestions: Question[],
  currentIndex: number
): number | null {
  for (let i = currentIndex + 1; i < activeQuestions.length; i++) {
    if (activeQuestions[i]) return i;
  }
  return null;
}

/**
 * Returns a human-readable progress label.
 */
export function getAdaptiveProgressLabel(
  currentIndex: number,
  activeQuestions: Question[]
): string {
  const remaining = activeQuestions.length - currentIndex;
  if (remaining <= 0) return 'Almost done!';
  if (remaining === 1) return '1 question left';
  return `${remaining} questions left`;
}
