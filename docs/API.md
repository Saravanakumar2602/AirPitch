# AirPitch — API Specification (Phase 0)

**Base URL (Local Dev)**: `http://localhost:3001`  
**Base URL (Production)**: `https://<api-id>.execute-api.<region>.amazonaws.com`  
**Content-Type**: `application/json`  
**Timestamps**: All timestamps in requests and responses use ISO-8601 **UTC** (`Z`).

---

## 1. Health Check

### `GET /health`
Verifies API Lambda availability and active data mode (`live` vs `demo`).

**Response `200 OK`**:
```json
{
  "status": "ok",
  "service": "airpitch-api",
  "mode": "live",
  "timestampUtc": "2026-12-18T10:30:00.000Z"
}
```

---

## 2. Grounds

### `GET /grounds`
Returns all configured cricket grounds.

**Response `200 OK`**:
```json
{
  "grounds": [
    {
      "groundId": "ground-iitd-oval",
      "name": "IIT Delhi Main Cricket Ground",
      "campusOrArea": "Hauz Khas, New Delhi",
      "latitude": 28.5450,
      "longitude": 77.1926,
      "isDefault": true,
      "createdAtUtc": "2026-12-18T10:00:00.000Z"
    }
  ]
}
```

### `POST /grounds`
Adds a new custom cricket ground. Validated with Zod.

**Request Body**:
```json
{
  "name": "JNU Sports Complex Ground",
  "campusOrArea": "Munirka, New Delhi",
  "latitude": 28.5402,
  "longitude": 77.1662
}
```

**Validation Rules**:
- `name`: string, 2–80 chars
- `campusOrArea`: string, 2–80 chars
- `latitude`: number, `-90` to `90`
- `longitude`: number, `-180` to `180`

**Response `201 Created`**: Returns the created `Ground` object.  
**Response `400 Bad Request`**: Zod validation error details.

---

## 3. Ground Recommendations & Confidence Comparison

### `GET /recommendations`
Evaluates all grounds (or a comma-separated subset `?groundIds=a,b`) against the latest stored station observations using the Confidence Engine and Recommendation Engine.

**Query Parameters**:
- `groundIds` (optional): Comma-separated list of ground IDs to compare.
- `demo` (optional): `true` to force deterministic demo fixtures.

**Response `200 OK`**:
```json
{
  "evaluatedAtUtc": "2026-12-18T10:30:00.000Z",
  "isDemoData": false,
  "aqiStandard": "US_EPA",
  "recommendations": [
    {
      "ground": {
        "groundId": "ground-a",
        "name": "Campus North Oval",
        "campusOrArea": "Sector 14",
        "latitude": 28.5450,
        "longitude": 77.1926,
        "isDefault": true,
        "createdAtUtc": "2026-12-18T10:00:00.000Z"
      },
      "rank": 1,
      "status": "recommended",
      "aqi": 85,
      "aqiCategory": "moderate",
      "healthAdvisory": "Air quality is acceptable; unusually sensitive individuals should consider reducing prolonged exertion.",
      "nearestStation": {
        "stationId": "openaq-2178",
        "stationName": "IIT Campus Monitoring Station",
        "distanceKm": 0.3,
        "observedAtUtc": "2026-12-18T10:20:00.000Z",
        "readingAgeMinutes": 10,
        "pm25": 28.4,
        "pm10": 72.1
      },
      "nearbyStationsCount": 2,
      "confidence": {
        "score": 93,
        "level": "high",
        "distanceKm": 0.3,
        "readingAgeMinutes": 10,
        "dataCompletenessRatio": 1.0,
        "distanceFactor": 0.905,
        "freshnessFactor": 0.920,
        "completenessFactor": 1.0,
        "hasConflictingStations": false,
        "conflictDetails": null,
        "reasons": [
          "Station is 0.30 km away (high spatial relevance).",
          "Reading is 10 minutes old (fresh).",
          "Both PM2.5 and PM10 measurements are available."
        ]
      },
      "explanation": [
        "Ranked #1: Moderate AQI (85) backed by High Data Confidence (93/100).",
        "Preferred over Ground B (AQI 62) because Ground B relies on an 8.0 km distant reading from 4 hours ago (Confidence 18/100)."
      ],
      "isDemoData": false
    }
  ],
  "stations": [
    {
      "stationId": "openaq-2178",
      "stationName": "IIT Campus Monitoring Station",
      "provider": "openaq",
      "latitude": 28.5475,
      "longitude": 77.1930,
      "observedAtUtc": "2026-12-18T10:20:00.000Z",
      "ingestedAtUtc": "2026-12-18T10:25:00.000Z",
      "calculatedAqi": 85,
      "dominantPollutant": "pm25",
      "dataSourceType": "measured"
    }
  ]
}
```

---

## 4. Practice Window & Hourly Forecast

### `GET /grounds/:groundId/forecast`
Returns model-generated hourly forecast points (Open-Meteo CAMS) and identifies the best contiguous practice window for the requested duration.

**Query Parameters**:
- `durationHours` (optional, default `2`, allowed `1`–`4`): Desired practice session length.
- `demo` (optional): `true` to use deterministic demo forecast fixtures.

**Response `200 OK`**:
```json
{
  "groundId": "ground-a",
  "provider": "open-meteo",
  "modelName": "CAMS",
  "dataSourceType": "model_forecast",
  "disclaimer": "Hourly values are model-generated forecasts from Open-Meteo (CAMS), not direct ground-station measurements.",
  "generatedAtUtc": "2026-12-18T10:00:00.000Z",
  "durationHours": 2,
  "bestWindow": {
    "startTimeUtc": "2026-12-18T11:00:00.000Z",
    "endTimeUtc": "2026-12-18T13:00:00.000Z",
    "averageAqi": 78,
    "maxAqi": 82,
    "aqiCategory": "moderate",
    "recommendation": "suitable",
    "summary": "Best 2-hour window today with average forecast AQI 78 (Moderate)."
  },
  "hourly": [
    {
      "timeUtc": "2026-12-18T10:00:00.000Z",
      "pm25": 29.1,
      "pm10": 68.0,
      "calculatedAqi": 87,
      "dataSourceType": "model_forecast"
    }
  ],
  "isDemoData": false
}
```

**Response `404 Not Found`**: If `groundId` does not exist.

---

## 5. Manual Ingestion Trigger (Admin / Dev)

### `POST /ingest`
Triggers an on-demand ingestion cycle (same logic as EventBridge Scheduler) for testing or immediate refresh. Protected or disabled in production unless authorized.

**Response `200 OK`**:
```json
{
  "status": "completed",
  "stationsUpdated": 12,
  "forecastsUpdated": 4,
  "mode": "live",
  "completedAtUtc": "2026-12-18T10:31:00.000Z"
}
```

---

## Error Format
All `4xx` / `5xx` errors follow a consistent structure:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Latitude must be between -90 and 90.",
    "details": []
  }
}
```
