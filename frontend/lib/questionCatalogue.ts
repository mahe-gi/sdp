import type { FeatureVector } from './types';

export type FeatureKey = keyof FeatureVector;

export interface AnswerOption {
  label: string;
  value: number;
}

export interface Question {
  id: string;
  featureKey: FeatureKey;
  /** Conversational question text shown to the user */
  text: string;
  /** Optional helper text shown below the question */
  helper?: string;
  inputType: 'options' | 'number';
  options?: AnswerOption[];
  min?: number;
  max?: number;
}

/**
 * Flat list of questions — one shown at a time in conversational flow.
 * Order is clinically meaningful: start with the most visually obvious,
 * then symptoms, then location, then history.
 */
export const QUESTIONS: Question[] = [
  // ── Visual appearance ──────────────────────────────────────────────────────
  {
    id: 'erythema',
    featureKey: 'erythema',
    text: 'Is the affected area red or pink?',
    helper: 'Look at the skin colour compared to surrounding unaffected skin.',
    inputType: 'options',
    options: [
      { label: 'Not red', value: 0 },
      { label: 'Slightly red', value: 1 },
      { label: 'Moderately red', value: 2 },
      { label: 'Very red', value: 3 },
    ],
  },
  {
    id: 'scaling',
    featureKey: 'scaling',
    text: 'Is there any flaking or scaling of the skin?',
    helper: 'Scaling looks like dry, peeling, or flaky skin on the surface.',
    inputType: 'options',
    options: [
      { label: 'No flaking', value: 0 },
      { label: 'Slight flaking', value: 1 },
      { label: 'Moderate flaking', value: 2 },
      { label: 'Heavy flaking', value: 3 },
    ],
  },
  {
    id: 'definite_borders',
    featureKey: 'definite_borders',
    text: 'Does the rash have clear, sharp edges?',
    helper: 'Sharp borders mean you can clearly see where the rash ends and normal skin begins.',
    inputType: 'options',
    options: [
      { label: 'Blurry edges', value: 0 },
      { label: 'Somewhat defined', value: 1 },
      { label: 'Mostly clear', value: 2 },
      { label: 'Very sharp edges', value: 3 },
    ],
  },
  {
    id: 'polygonal_papules',
    featureKey: 'polygonal_papules',
    text: 'Are there small raised bumps that look flat-topped or angular?',
    helper: 'These are small, firm bumps with a flat top — not round like a blister.',
    inputType: 'options',
    options: [
      { label: 'None', value: 0 },
      { label: 'A few', value: 1 },
      { label: 'Several', value: 2 },
      { label: 'Many', value: 3 },
    ],
  },
  {
    id: 'follicular_papules',
    featureKey: 'follicular_papules',
    text: 'Are there small bumps centred around hair follicles?',
    helper: 'These appear as tiny bumps at the base of individual hairs.',
    inputType: 'options',
    options: [
      { label: 'None', value: 0 },
      { label: 'A few', value: 1 },
      { label: 'Several', value: 2 },
      { label: 'Many', value: 3 },
    ],
  },

  // ── Symptoms ───────────────────────────────────────────────────────────────
  {
    id: 'itching',
    featureKey: 'itching',
    text: 'How itchy is the affected area?',
    helper: 'Rate the itch at its worst — not just right now.',
    inputType: 'options',
    options: [
      { label: 'No itch', value: 0 },
      { label: 'Mild itch', value: 1 },
      { label: 'Moderate itch', value: 2 },
      { label: 'Severe itch', value: 3 },
    ],
  },
  {
    id: 'koebner_phenomenon',
    featureKey: 'koebner_phenomenon',
    text: 'Do new patches appear after scratching or a skin injury?',
    helper: 'This is called the Koebner phenomenon — new lesions forming at sites of trauma.',
    inputType: 'options',
    options: [
      { label: 'No', value: 0 },
      { label: 'Rarely', value: 1 },
      { label: 'Sometimes', value: 2 },
      { label: 'Often', value: 3 },
    ],
  },
  {
    id: 'oral_mucosal_involvement',
    featureKey: 'oral_mucosal_involvement',
    text: 'Is there any involvement of the mouth or lips?',
    helper: 'Look for white patches, sores, or redness inside the mouth or on the lips.',
    inputType: 'options',
    options: [
      { label: 'No', value: 0 },
      { label: 'Slight', value: 1 },
      { label: 'Moderate', value: 2 },
      { label: 'Significant', value: 3 },
    ],
  },

  // ── Body location ──────────────────────────────────────────────────────────
  {
    id: 'knee_and_elbow_involvement',
    featureKey: 'knee_and_elbow_involvement',
    text: 'Are the elbows or knees affected?',
    helper: 'Involvement of these bony areas is a key distinguishing feature for some conditions.',
    inputType: 'options',
    options: [
      { label: 'Not affected', value: 0 },
      { label: 'Slightly', value: 1 },
      { label: 'Moderately', value: 2 },
      { label: 'Significantly', value: 3 },
    ],
  },
  {
    id: 'scalp_involvement',
    featureKey: 'scalp_involvement',
    text: 'Is the scalp affected?',
    helper: 'Check for redness, flaking, or thickened patches on the scalp.',
    inputType: 'options',
    options: [
      { label: 'Not affected', value: 0 },
      { label: 'Slightly', value: 1 },
      { label: 'Moderately', value: 2 },
      { label: 'Significantly', value: 3 },
    ],
  },

  // ── Personal history ───────────────────────────────────────────────────────
  {
    id: 'age',
    featureKey: 'age',
    text: 'How old is the patient?',
    helper: 'Age helps narrow down which conditions are most likely.',
    inputType: 'number',
    min: 0,
    max: 120,
  },
  {
    id: 'family_history',
    featureKey: 'family_history',
    text: 'Has anyone in your immediate family had a similar skin condition?',
    helper: 'Parents, siblings, or children with psoriasis or eczema increases your risk.',
    inputType: 'options',
    options: [
      { label: 'No family history', value: 0 },
      { label: 'Yes, family history', value: 1 },
    ],
  },
];

/** Total number of questions */
export const TOTAL_QUESTIONS = QUESTIONS.length;

// Keep STEPS for backward compatibility (used in StepShell totalSteps calc)
export const STEPS = QUESTIONS;
