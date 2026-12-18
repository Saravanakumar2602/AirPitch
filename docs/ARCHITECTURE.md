# AirPitch — System & Cloud Architecture (Phase 0)

---

## 1. High-Level AWS Architecture

AirPitch separates **data ingestion** from **user-facing queries** using an event-driven serverless pipeline. This ensures fast dashboard loads, predictable AWS costs, and protection against external API rate limits.

```text
+-----------------------+       Every 15 mins       +--------------------------+
| Amazon EventBridge    | ------------------------> | Data Ingestion Lambda    |
| Scheduler             |                           | (Node.js 20 / TypeScript)|
+-----------------------+                           +------------+-------------+
                                                                 |
                                        +------------------------+------------------------+
                                        v                                                 v
                         +------------------------------+                  +------------------------------+
                         | OpenAQ API v3                |                  | Open-Meteo Air Quality API   |
                         | (Station Measurements)       |                  | (CAMS Hourly Forecasts)      |
                         +------------------------------+                  +------------------------------+
                                        |                                                 |
                                        +------------------------+------------------------+
                                                                 v
                                                    +--------------------------+
                                                    | Normalize, Validate (Zod)|
                                                    | & Compute US EPA AQI     |
                                                    +------------+-------------+
                                                                 |
                                                                 v
                                                    +--------------------------+
                                                    | Amazon DynamoDB          |
                                                    | (AirPitchTable)          |
                                                    +------------+-------------+
                                                                 ^
                                                                 | Read/Write
+-----------------------+       HTTPS               +------------+-------------+
| React SPA             | ------------------------> | Amazon API Gateway       |
| (AWS Amplify)         | <------------------------ | (HTTP API)               |
+-----------------------+       JSON                +------------+-------------+
                                                                 |
                                                                 v
                                                    +--------------------------+
                                                    | API Lambda               |
                                                    | - Confidence Engine      |
                                                    | - Recommendation Engine  |
                                                    | - Practice Window Engine |
                                                    +--------------------------+
```

**Observability**: Both Lambdas emit structured JSON logs to **Amazon CloudWatch Logs** with request IDs, provider latency, rate-limit remaining headers, and ingestion counts.

---

## 2. Core Data Models (`shared/types`)

### Ground
```typescript
export interface Ground {
  groundId: string;          // e.g., "ground-iitd-oval"
  name: string;              // e.g., "IIT Delhi Main Cricket Ground"
  campusOrArea: string;      // e.g., "Hauz Khas, New Delhi"
  latitude: number;          // WGS84
  longitude: number;         // WGS84
  isDefault: boolean;
  createdAtUtc: string;      // ISO-8601 UTC
}
```

### StationObservation (Measured Data — OpenAQ v3)
```typescript
export interface PollutantReading {
  parameter: 'pm25' | 'pm10' | 'no2' | 'so2' | 'o3' | 'co';
  value: number;
  unit: string;              // e.g., "µg/m³"
  observedAtUtc: string;     // Original sensor timestamp in UTC
}

export interface StationObservation {
  stationId: string;
  stationName: string;
  provider: string;          // e.g., "openaq"
  latitude: number;
  longitude: number;
  observedAtUtc: string;     // Most recent primary pollutant timestamp
  ingestedAtUtc: string;     // When AirPitch fetched it
  pollutants: Partial<Record<'pm25' | 'pm10' | 'no2' | 'so2' | 'o3' | 'co', PollutantReading>>;
  calculatedAqi: number | null;       // US EPA AQI (null if PM2.5 & PM10 both missing)
  dominantPollutant: 'pm25' | 'pm10' | null;
  dataSourceType: 'measured';
}
```

### HourlyForecast (Model Data — Open-Meteo CAMS)
```typescript
export interface HourlyForecastPoint {
  timeUtc: string;           // ISO-8601 UTC hour
  pm25: number | null;
  pm10: number | null;
  calculatedAqi: number | null;
  dataSourceType: 'model_forecast';
}

export interface GroundForecast {
  groundId: string;
  provider: 'open-meteo';
  modelName: string;         // e.g., "CAMS"
  generatedAtUtc: string;
  hourly: HourlyForecastPoint[];
}
```

### ConfidenceAssessment
```typescript
export type ConfidenceLevel = 'high' | 'moderate' | 'low' | 'insufficient';

export interface ConfidenceBreakdown {
  score: number;             // 0–100 heuristic score
  level: ConfidenceLevel;
  distanceKm: number | null;
  readingAgeMinutes: number | null;
  dataCompletenessRatio: number; // 0.0–1.0
  distanceFactor: number;    // D = exp(-distanceKm / 3)
  freshnessFactor: number;   // F = exp(-readingAgeMinutes / 120)
  completenessFactor: number;// Q = dataCompletenessRatio
  hasConflictingStations: boolean;
  conflictDetails: string | null;
  reasons: string[];
}
```

### GroundRecommendation
```typescript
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

export interface GroundRecommendation {
  ground: Ground;
  rank: number | null;       // null if insufficient_evidence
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
  explanation: string[];     // Transparent bullet-point decision reasons
  isDemoData: boolean;
}
```

---

## 3. DynamoDB Single-Table Design

We use one DynamoDB table (`AirPitchTable`) with On-Demand capacity (`PAY_PER_REQUEST`) to stay within free/low-cost serverless limits.

| Entity | PK | SK | Attributes / Notes |
| --- | --- | --- | --- |
| **Ground** | `GROUND#<groundId>` | `METADATA` | `name`, `campusOrArea`, `latitude`, `longitude`, `isDefault`, `createdAtUtc` |
| **Ground Index Item** | `GROUNDS` | `GROUND#<groundId>` | Lightweight item for fast `Query` of all grounds without `Scan` |
| **Station Observation** | `STATION#<stationId>` | `LATEST` | Latest normalized `StationObservation`, `ttl` (optional 7-day cleanup) |
| **Ground-Station Link** | `GROUND#<groundId>` | `STATION#<stationId>` | Cached nearby station reference + distanceKm |
| **Ground Forecast** | `GROUND#<groundId>` | `FORECAST#LATEST` | `GroundForecast` JSON + `generatedAtUtc` + `ttl` (24h) |

---

## 4. Confidence & Recommendation Algorithms

### A. Haversine Distance
Computes great-circle distance $d$ (km) between ground $(\phi_1, \lambda_1)$ and station $(\phi_2, \lambda_2)$ with Earth radius $R = 6371\text{ km}$:
$$a = \sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right), \quad d = 2R \cdot \text{atan2}(\sqrt{a}, \sqrt{1-a})$$

### B. Data Confidence Score (Engineering Heuristic)
All weights and decay constants are stored in `backend/src/config/confidence.ts`:
$$C = 100 \times (w_D \cdot D + w_F \cdot F + w_Q \cdot Q)$$
Default configuration:
- $w_D = 0.4$, $w_F = 0.4$, $w_Q = 0.2$
- $D = \exp(-\text{distanceKm} / 3)$
- $F = \exp(-\text{readingAgeMinutes} / 120)$
- $Q = \frac{\text{availableExpectedPollutants}}{\text{expectedPollutantsCount}}$ (e.g., PM2.5 and PM10 as core pollutants, plus bonus/secondary if configured)

**Multi-Station Conflict Penalty**:
If $\ge 2$ stations are within `conflictRadiusKm` (default `5 km`) and recent (`<= 180 min`), and $\max(\text{AQI}) - \min(\text{AQI}) > 40$, AirPitch flags `hasConflictingStations = true`, applies a configurable penalty (e.g., `-15` points, floored at 0), and surfaces the spread in `conflictDetails`.

**Confidence Levels**:
- `high`: $C \ge 70$
- `moderate`: $40 \le C < 70$
- `low`: $15 \le C < 40$
- `insufficient`: $C < 15$ or no station within `maxSearchRadiusKm` (default `25 km`) or `readingAgeMinutes > 720` (12 hours) or `calculatedAqi === null`.

### C. US EPA AQI Calculation
When OpenAQ provides raw $\text{PM}_{2.5}$ ($\mu\text{g/m}^3$) and/or $\text{PM}_{10}$ ($\mu\text{g/m}^3$), AQI is computed via standard US EPA piecewise linear interpolation:
$$I = \frac{I_{\text{high}} - I_{\text{low}}}{C_{\text{high}} - C_{\text{low}}} (C - C_{\text{low}}) + I_{\text{low}}$$
The overall station AQI is $\max(I_{\text{PM2.5}}, I_{\text{PM10}})$.

### D. Transparent Ground Recommendation Rules
1. **Insufficient Evidence Guard**: If `confidence.level === 'insufficient'` or `aqi === null`, status is `insufficient_evidence` (`rank = null`). It is never ranked above evidence-backed grounds.
2. **Hazardous Air Guard**:
   - If `aqi > 200` (`very_unhealthy` or `hazardous`): status is `not_recommended` regardless of how high confidence is.
   - If `aqi` is `151–200` (`unhealthy`): status is `not_recommended` (recommend indoor/postpone).
   - If `aqi` is `101–150` (`unhealthy_sensitive`): status is `caution`.
   - If `aqi <= 100`: `recommended` if confidence is `high` or `moderate`; `caution` if confidence is `low` (because uncertainty is high).
3. **Ranking Score (for eligible grounds)**:
   Eligible grounds are sorted by a transparent composite priority:
   - Tier 1: `recommended` before `caution` before `not_recommended`
   - Within the same tier, balance lower AQI with higher confidence (e.g., effective penalty `aqi + (100 - confidenceScore) * 0.5`) so a fresh, nearby AQI 85 (`C=92`, score `89`) beats a distant, stale AQI 62 (`C=18`, score `103`).

---

## 5. Security & Cost Controls

- **IAM Least Privilege**:
  - Ingestion Lambda: `dynamodb:PutItem`, `dynamodb:BatchWriteItem`, `dynamodb:Query` on `AirPitchTable` only.
  - API Lambda: `dynamodb:GetItem`, `dynamodb:PutItem` (grounds), `dynamodb:Query` on `AirPitchTable` only.
- **Secrets**: `OPENAQ_API_KEY` passed via SAM parameter (`NoEcho: true`) into Lambda environment variables.
- **CORS**: API Gateway HTTP API configured with explicit allowed origins (`localhost` for dev, Amplify domain for prod).
