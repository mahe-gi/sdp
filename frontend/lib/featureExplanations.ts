/**
 * Maps raw feature names from feature_importance to human-readable explanations.
 * Used in the "Why this result?" section of the results page.
 */
export const FEATURE_LABELS: Record<string, string> = {
  // Clinical — user-facing
  erythema: 'Redness or pinkness of the skin',
  scaling: 'Scaling or flaking of the skin',
  definite_borders: 'Sharp, well-defined edges of the rash',
  itching: 'Itchiness of the affected area',
  koebner_phenomenon: 'New patches appearing after scratching or injury',
  polygonal_papules: 'Flat-topped or angular raised bumps',
  follicular_papules: 'Bumps around hair follicles',
  oral_mucosal_involvement: 'Involvement of the mouth or lips',
  knee_and_elbow_involvement: 'Elbows or knees being affected',
  scalp_involvement: 'Scalp being affected',
  family_history: 'Family history of similar skin conditions',
  age: 'Patient age',

  // Microscopic — translated to lay terms
  melanin_incontinence: 'Pigment changes in skin layers',
  eosinophils_in_infiltrate: 'Immune cell activity (eosinophils)',
  pnl_infiltrate: 'Inflammatory cell infiltration',
  fibrosis_of_papillary_dermis: 'Skin tissue scarring',
  exocytosis: 'Immune cells entering the outer skin layer',
  acanthosis: 'Thickening of the outer skin layer',
  hyperkeratosis: 'Excessive skin hardening',
  parakeratosis: 'Abnormal skin cell maturation',
  clubbing_of_rete_ridges: 'Irregular skin layer structure',
  elongation_of_rete_ridges: 'Extended skin layer projections',
  thinning_of_suprapapillary_epidermis: 'Thinning of the upper skin layer',
  spongiform_pustule: 'Fluid-filled skin pockets',
  munro_microabcess: 'Microscopic skin abscesses',
  focal_hypergranulosis: 'Localised skin granule buildup',
  disappearance_of_granular_layer: 'Loss of skin granule layer',
  vacuolisation_and_damage_of_basal_layer: 'Damage to the base skin layer',
  spongiosis: 'Fluid accumulation between skin cells',
  saw_tooth_appearance_of_retes: 'Jagged skin layer pattern',
  follicular_horn_plug: 'Blocked hair follicles',
  perifollicular_parakeratosis: 'Abnormal cells around hair follicles',
  inflammatory_mononuclear_infiltrate: 'Chronic inflammatory cell activity',
  band_like_infiltrate: 'Dense band of inflammatory cells',
};

/**
 * Next steps advice per condition.
 * Clinically grounded, not alarmist.
 */
export const NEXT_STEPS: Record<string, string[]> = {
  psoriasis: [
    'Consult a dermatologist to confirm the diagnosis and discuss treatment options.',
    'Avoid known triggers such as stress, skin injuries, and certain medications.',
    'Keep skin moisturised — emollients can reduce flare-ups.',
    'Topical treatments (corticosteroids, vitamin D analogues) are often first-line.',
  ],
  seborrheic_dermatitis: [
    'Use medicated shampoos containing ketoconazole, selenium sulphide, or zinc pyrithione.',
    'Gently cleanse affected areas daily to reduce oil and flaking.',
    'Antifungal creams can help for facial or body involvement.',
    'See a dermatologist if symptoms persist beyond 4 weeks.',
  ],
  lichen_planus: [
    'Consult a dermatologist — lichen planus can affect nails, hair, and mucous membranes.',
    'Avoid potential triggers such as certain medications (NSAIDs, beta-blockers).',
    'Topical corticosteroids are commonly prescribed for skin lesions.',
    'Oral involvement should be evaluated by a dentist or oral medicine specialist.',
  ],
  pityriasis_rosea: [
    'This condition usually resolves on its own within 6–12 weeks.',
    'Avoid hot showers and tight clothing, which can worsen itching.',
    'Antihistamines or mild topical steroids can help with itching.',
    'See a doctor if the rash persists beyond 3 months or spreads significantly.',
  ],
  chronic_dermatitis: [
    'Identify and avoid triggers — common ones include soaps, detergents, and allergens.',
    'Moisturise regularly with fragrance-free emollients.',
    'Topical corticosteroids are effective for flare-ups.',
    'Consider patch testing with a dermatologist to identify contact allergens.',
  ],
  pityriasis_rubra_pilaris: [
    'Consult a dermatologist promptly — this condition can be extensive.',
    'Systemic treatments (retinoids, biologics) may be required for widespread disease.',
    'Emollients can help manage skin dryness and discomfort.',
    'Regular follow-up is important as the condition can evolve over time.',
  ],
};

/**
 * Returns confidence tier and associated colour/message.
 */
export function getConfidenceTier(confidence: number): {
  tier: 'high' | 'medium' | 'low';
  color: string;
  bgColor: string;
  message: string;
} {
  if (confidence >= 0.85) {
    return {
      tier: 'high',
      color: '#166534',
      bgColor: '#dcfce7',
      message: 'This pattern strongly matches known cases in our dataset.',
    };
  }
  if (confidence >= 0.60) {
    return {
      tier: 'medium',
      color: '#92400e',
      bgColor: '#fef3c7',
      message: 'There is reasonable confidence in this result, but symptoms overlap with other conditions.',
    };
  }
  return {
    tier: 'low',
    color: '#9a3412',
    bgColor: '#ffedd5',
    message: 'Symptoms are ambiguous. Multiple conditions are possible — professional evaluation is strongly recommended.',
  };
}
