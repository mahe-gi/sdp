/**
 * Plain-language descriptions for each of the six disease labels
 * returned by the prediction model.
 *
 * Keys match the `prediction` field in PredictionResult (snake_case).
 */
export const DISEASE_DESCRIPTIONS: Record<string, string> = {
  psoriasis:
    'Psoriasis is a chronic skin condition where the immune system speeds up skin cell growth, causing thick, scaly patches. It is not contagious and can often be managed with treatment.',

  seborrheic_dermatitis:
    'Seborrheic dermatitis is a common condition that causes scaly patches, red skin, and stubborn dandruff. It mainly affects oily areas like the scalp, face, and chest.',

  lichen_planus:
    'Lichen planus is an inflammatory condition that can affect the skin, nails, hair, and mucous membranes. It typically appears as flat-topped, purplish bumps that may itch.',

  pityriasis_rosea:
    'Pityriasis rosea is a generally mild rash that usually starts as a single large patch and then spreads. It often clears up on its own within a few weeks to months.',

  chronic_dermatitis:
    'Chronic dermatitis (eczema) is a long-lasting skin inflammation that causes dry, itchy, and irritated skin. Triggers can include allergens, irritants, and stress.',

  pityriasis_rubra_pilaris:
    'Pityriasis rubra pilaris is a rare skin disorder that causes reddish-orange scaly patches and thickening of the skin on the palms and soles. It can sometimes resolve on its own.',
};
