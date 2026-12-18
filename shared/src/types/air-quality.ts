export type PollutantId = 'pm25' | 'pm10' | 'no2' | 'so2' | 'o3' | 'co';

export type ConfidenceLevel = 'high' | 'moderate' | 'low' | 'insufficient';

export type AqiCategory =
  | 'good'
  | 'moderate'
  | 'unhealthy_sensitive'
  | 'unhealthy'
  | 'very_unhealthy'
  | 'hazardous'
  | 'unavailable';

export type RecommendationStatus =
  | 'recommended'
  | 'caution'
  | 'not_recommended'
  | 'insufficient_evidence';

export interface Ground {
  groundId: string;
  name: string;
  campusOrArea: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
  createdAtUtc: string;
}

export interface PollutantReading {
  parameter: PollutantId;
  value: number;
  unit: string;
  observedAtUtc: string;
}

export interface StationObservation {
  stationId: string;
  stationName: string;
  provider: string;
  latitude: number;
  longitude: number;
  observedAtUtc: string;
  ingestedAtUtc: string;
  pollutants: Partial<Record<PollutantId, PollutantReading>>;
  calculatedAqi: number | null;
  dominantPollutant: 'pm25' | 'pm10' | null;
  dataSourceType: 'measured';
}

export interface HourlyForecastPoint {
  timeUtc: string;
  pm25: number | null;
  pm10: number | null;
  calculatedAqi: number | null;
  dataSourceType: 'model_forecast';
}

export interface GroundForecast {
  groundId: string;
  provider: 'open-meteo';
  modelName: string;
  generatedAtUtc: string;
  hourly: HourlyForecastPoint[];
}

export interface ConfidenceBreakdown {
  score: number;
  level: ConfidenceLevel;
  distanceKm: number | null;
  readingAgeMinutes: number | null;
  dataCompletenessRatio: number;
  distanceFactor: number;
  freshnessFactor: number;
  completenessFactor: number;
  hasConflictingStations: boolean;
  conflictDetails: string | null;
  reasons: string[];
}

export interface GroundRecommendation {
  ground: Ground;
  rank: number | null;
  status: RecommendationStatus;
  aqi: number | null;
  aqiCategory: AqiCategory;
  healthAdvisory: string;
  nearestStation: {
    stationId: string;
    stationName: string;
    distanceKm: number;
    observedAtUtc: string;
    readingAgeMinutes: number;
    pm25: number | null;
    pm10: number | null;
  } | null;
  nearbyStationsCount: number;
  confidence: ConfidenceBreakdown;
  explanation: string[];
  isDemoData: boolean;
}

export interface HealthResponse {
  status: 'ok';
  service: 'airpitch-api';
  mode: 'live' | 'demo';
  timestampUtc: string;
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown[];
  };
}
