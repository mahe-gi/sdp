import type { FeatureVector } from './types';
import type { FeatureKey } from './questionCatalogue';

export type Answers = Partial<Record<FeatureKey, number>>;

export type MapperResult =
  | { ok: true; vector: FeatureVector }
  | { ok: false; field: FeatureKey; message: string };

/** All 22 microscopic histology fields — always defaulted to 0. */
const MICROSCOPIC_DEFAULTS: Partial<FeatureVector> = {
  melanin_incontinence: 0,
  eosinophils_in_infiltrate: 0,
  pnl_infiltrate: 0,
  fibrosis_of_papillary_dermis: 0,
  exocytosis: 0,
  acanthosis: 0,
  hyperkeratosis: 0,
  parakeratosis: 0,
  clubbing_of_rete_ridges: 0,
  elongation_of_rete_ridges: 0,
  thinning_of_suprapapillary_epidermis: 0,
  spongiform_pustule: 0,
  munro_microabcess: 0,
  focal_hypergranulosis: 0,
  disappearance_of_granular_layer: 0,
  vacuolisation_and_damage_of_basal_layer: 0,
  spongiosis: 0,
  saw_tooth_appearance_of_retes: 0,
  follicular_horn_plug: 0,
  perifollicular_parakeratosis: 0,
  inflammatory_mononuclear_infiltrate: 0,
  band_like_infiltrate: 0,
};

/** Ordinal clinical fields answered by the user (0–3). */
const ORDINAL_CLINICAL_FIELDS: FeatureKey[] = [
  'erythema',
  'scaling',
  'definite_borders',
  'itching',
  'koebner_phenomenon',
  'polygonal_papules',
  'follicular_papules',
  'oral_mucosal_involvement',
  'knee_and_elbow_involvement',
  'scalp_involvement',
];

/**
 * Translates user answers into a complete 34-field FeatureVector.
 *
 * Returns { ok: false } with the offending field and a message if:
 *   - age is missing, not an integer, or outside [0, 120]
 *
 * All 22 microscopic histology fields are set to 0.
 * All ordinal clinical fields not answered default to 0.
 */
export function mapAnswersToFeatureVector(answers: Answers): MapperResult {
  // Validate age
  const rawAge = answers['age'];
  if (
    rawAge === undefined ||
    rawAge === null ||
    !Number.isInteger(rawAge) ||
    rawAge < 0 ||
    rawAge > 120
  ) {
    return {
      ok: false,
      field: 'age',
      message: 'Age must be a whole number between 0 and 120.',
    };
  }

  // Build ordinal clinical values (default 0 if not answered)
  // We use a plain Record here to avoid the narrow union types in FeatureVector
  const clinicalValues: Record<string, number> = {};
  for (const field of ORDINAL_CLINICAL_FIELDS) {
    const val = answers[field];
    clinicalValues[field] = (val !== undefined && Number.isInteger(val)) ? val : 0;
  }

  // family_history: 0 or 1, default 0
  const rawFamilyHistory = answers['family_history'];
  const familyHistory: 0 | 1 =
    rawFamilyHistory === 1 ? 1 : 0;

  const vector: FeatureVector = {
    age: rawAge,
    family_history: familyHistory,
    // Ordinal clinical fields (cast — types.ts has them as 0|1 but backend accepts 0–3)
    erythema: (clinicalValues.erythema ?? 0) as FeatureVector['erythema'],
    scaling: (clinicalValues.scaling ?? 0) as FeatureVector['scaling'],
    definite_borders: (clinicalValues.definite_borders ?? 0) as FeatureVector['definite_borders'],
    itching: (clinicalValues.itching ?? 0) as FeatureVector['itching'],
    koebner_phenomenon: (clinicalValues.koebner_phenomenon ?? 0) as FeatureVector['koebner_phenomenon'],
    polygonal_papules: (clinicalValues.polygonal_papules ?? 0) as FeatureVector['polygonal_papules'],
    follicular_papules: (clinicalValues.follicular_papules ?? 0) as FeatureVector['follicular_papules'],
    oral_mucosal_involvement: (clinicalValues.oral_mucosal_involvement ?? 0) as FeatureVector['oral_mucosal_involvement'],
    knee_and_elbow_involvement: (clinicalValues.knee_and_elbow_involvement ?? 0) as FeatureVector['knee_and_elbow_involvement'],
    scalp_involvement: (clinicalValues.scalp_involvement ?? 0) as FeatureVector['scalp_involvement'],
    // Microscopic histology — always 0
    ...MICROSCOPIC_DEFAULTS,
  } as FeatureVector;

  return { ok: true, vector };
}
