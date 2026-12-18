# AirPitch — Better air. Better play.

**AirPitch** is an uncertainty-aware air-quality decision-support platform that helps campus cricket captains choose suitable practice grounds and time windows during spells of winter smog.

Built by **Team Kyro** for **Winter Hacks — Bharat Builds Tour × AWS Builder Center** (Submission Deadline: December 20, 2026).

---

## The Problem: Clear Air Window

During winter smog episodes, a generic AQI number is not enough to decide where or when to practice. One cricket ground may have a monitoring station 300 metres away reporting 10 minutes ago (AQI 85), while another ground's nearest station is 8 kilometres away and last reported 4 hours ago (AQI 62).

Treating both readings as equally trustworthy leads to bad decisions. **AirPitch** evaluates the **reliability (confidence)** of air-quality readings *before* ranking grounds—communicating station distance, reading freshness, data completeness, and conflicting nearby sensors transparently.

---

## Key Capabilities

- **Ground Management & Interactive Map**: Select or add campus cricket grounds, view nearby monitoring stations, and inspect spatial coverage on an OpenStreetMap-powered map.
- **Data Confidence Engine**: Computes a transparent 0–100 heuristic confidence score from station proximity, reading age, and pollutant completeness using configurable weights and Haversine distance.
- **Explainable Ground Recommendations**: Ranks grounds using both air quality (US EPA AQI standard) and data confidence independently, refusing to recommend grounds with insufficient evidence and never labeling hazardous air as safe.
- **Practice Window Intelligence**: Separates **measured station observations** (OpenAQ v3) from **model-generated hourly forecasts** (Open-Meteo CAMS) to identify better practice windows for a chosen practice duration, or recommend indoor/postponed practice.
- **Scheduled Cloud Ingestion**: Uses Amazon EventBridge + AWS Lambda + Amazon DynamoDB so frontend requests never hammer external APIs directly.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Lucide Icons, Recharts, React Leaflet, OpenStreetMap |
| **Backend** | Node.js, TypeScript, AWS Lambda, Amazon API Gateway, AWS SDK v3, Zod |
| **Database** | Amazon DynamoDB |
| **Infrastructure** | AWS SAM, Amazon EventBridge Scheduler, AWS Amplify, Amazon CloudWatch |
| **External APIs** | OpenAQ API v3 (station observations), Open-Meteo Air Quality API (hourly model forecasts) |
| **Testing** | Vitest (unit tests, integration tests, deterministic mock fixtures) |

---

## Repository Structure

```text
airpitch/
├── frontend/          # React + Vite + Tailwind + Leaflet + Recharts dashboard
├── backend/           # TypeScript Lambda handlers, engines, providers, repositories
├── shared/            # Shared TypeScript types and AQI/confidence constants
├── infrastructure/    # AWS SAM template (template.yaml)
├── docs/              # Planning, architecture, and API documentation
│   ├── PROJECT_PLAN.md
│   ├── ARCHITECTURE.md
│   └── API.md
├── .env.example
├── .gitignore
├── README.md
└── package.json
```

---

## Documentation

- [Project Plan & 2-Day Sprint Schedule](docs/PROJECT_PLAN.md)
- [System & AWS Architecture](docs/ARCHITECTURE.md)
- [API Specification](docs/API.md)

---

## Data Attribution & Disclaimers

- **Station Observations**: Powered by [OpenAQ](https://openaq.org/) API v3.
- **Model Forecasts**: Powered by [Open-Meteo](https://open-meteo.com/) Air Quality API (Copernicus Atmosphere Monitoring Service).
- **Confidence Scores**: AirPitch confidence scores (0–100) are engineering heuristics for decision support, not statistically validated probabilities.
- **Health Guidance**: AQI categories follow US EPA breakpoints computed from reported PM2.5 / PM10 concentrations.

---

## Current Status

**Phase 0 — Project Planning & Architecture** (Completed). Awaiting approval to begin Phase 1.
