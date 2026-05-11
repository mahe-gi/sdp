export interface FeatureVector {
  age: number;
  family_history: 0 | 1;
  erythema: 0 | 1;
  scaling: 0 | 1;
  definite_borders: 0 | 1;
  itching: 0 | 1;
  koebner_phenomenon: 0 | 1;
  polygonal_papules: 0 | 1;
  follicular_papules: 0 | 1;
  oral_mucosal_involvement: 0 | 1;
  knee_and_elbow_involvement: 0 | 1;
  scalp_involvement: 0 | 1;
  melanin_incontinence: 0 | 1 | 2 | 3;
  eosinophils_in_infiltrate: 0 | 1 | 2 | 3;
  pnl_infiltrate: 0 | 1 | 2 | 3;
  fibrosis_of_papillary_dermis: 0 | 1 | 2 | 3;
  exocytosis: 0 | 1 | 2 | 3;
  acanthosis: 0 | 1 | 2 | 3;
  hyperkeratosis: 0 | 1 | 2 | 3;
  parakeratosis: 0 | 1 | 2 | 3;
  clubbing_of_rete_ridges: 0 | 1 | 2 | 3;
  elongation_of_rete_ridges: 0 | 1 | 2 | 3;
  thinning_of_suprapapillary_epidermis: 0 | 1 | 2 | 3;
  spongiform_pustule: 0 | 1 | 2 | 3;
  munro_microabcess: 0 | 1 | 2 | 3;
  focal_hypergranulosis: 0 | 1 | 2 | 3;
  disappearance_of_granular_layer: 0 | 1 | 2 | 3;
  vacuolisation_and_damage_of_basal_layer: 0 | 1 | 2 | 3;
  spongiosis: 0 | 1 | 2 | 3;
  saw_tooth_appearance_of_retes: 0 | 1 | 2 | 3;
  follicular_horn_plug: 0 | 1 | 2 | 3;
  perifollicular_parakeratosis: 0 | 1 | 2 | 3;
  inflammatory_mononuclear_infiltrate: 0 | 1 | 2 | 3;
  band_like_infiltrate: 0 | 1 | 2 | 3;
}

export interface DiagnosisEntry {
  disease: string;
  confidence: number;
}

export interface PredictionResult {
  id: string;
  prediction: string;
  confidence: number;
  top_3: DiagnosisEntry[];
  feature_importance: Record<string, number>;
  model_version: string;
  created_at: string;
}

export interface HistoryListItem {
  id: string;
  created_at: string;
  age: number;
  prediction: string;
  confidence: number;
}

export interface HistoryRecord {
  id: string;
  created_at: string;
  feature_vector: FeatureVector;
  prediction: string;
  confidence: number;
  top_3: DiagnosisEntry[];
  feature_importance: Record<string, number>;
  model_version: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface ImageFeatureHints {
  erythema: number | null;
  scaling: number | null;
  definite_borders: number | null;
  polygonal_papules: number | null;
  follicular_papules: number | null;
  itching: number | null;
  koebner_phenomenon: number | null;
  oral_mucosal_involvement: number | null;
  knee_and_elbow_involvement: number | null;
  scalp_involvement: number | null;
  confidence: number;
  summary: string;
}
