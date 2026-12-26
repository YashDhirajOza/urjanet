# UrjaNet: energy management system for Indian microgrids

<p align="center"><img src="docs/banner.svg" alt="UrjaNet: see where the power flows" width="100%"></p>

It is 6 p.m. in May. The sun is going down, everybody is plugging in their car, and the battery is at 24%. Will it last until morning?

Most dashboards show you the 24%. **UrjaNet** is designed to answer the question. It is an energy management system for Indian microgrids with solar, batteries and EV chargers.

Built for the **VidyutAI Hackathon 2025** at **IIT Gandhinagar**, 4 and 5 October 2025.

<div align="center">

![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React_18-D3.js-61DAFB?logo=react&logoColor=black)
![MQTT](https://img.shields.io/badge/MQTT-Mosquitto-660066?logo=eclipsemosquitto&logoColor=white)
![InfluxDB](https://img.shields.io/badge/InfluxDB-2.7-22ADF6?logo=influxdb&logoColor=white)

![UrjaNet dashboard with energy flow, component health and alerts](docs/screenshots/dashboard.png)

*Dashboard with sample data.*

</div>

## Why

Rooftop solar and EV charging are growing fast, and small grids feel it first. Most monitoring tools tell an operator that something crossed a limit. UrjaNet is designed to also say what to do about it.

## What it does

- **Living energy flow.** A D3 diagram of power moving between solar, chargers, load and grid, refreshed every 5 seconds.
- **Component heartbeats.** Every asset gets a health score from 0 to 100, based on how far its readings are past warning and critical limits.
- **Alerts with an action.** An overheating inverter comes with "reduce load by 20% and increase ventilation", not just a red light.
- **Predictive twin.** A trend line over the last 30 minutes estimates when a battery will run low.
- **Room for AI control.** An API endpoint accepts recommendations from a reinforcement-learning agent and shows them to the operator.

## How it works

```mermaid
flowchart LR
    Sim["Simulator<br/>5 assets"] -- "MQTT" --> Broker["Mosquitto"] --> Ing["Ingestion"]
    Ing --> Influx[("InfluxDB<br/>telemetry")]
    Influx --> Diag["Diagnostics<br/>health, alerts"]
    Diag --> PG[("PostgreSQL<br/>assets, alerts")]
    Influx --> API["FastAPI"]
    PG --> API --> UI["React dashboard"]
    RL["RL agent<br/>(experimental)"] -. "recommendation" .-> API
```

The simulator replays solar, battery and EV charging profiles with a little noise, so the whole system can be shown without any hardware.

## Run it

You need Docker and Python 3.11.

```bash
docker compose up --build      # broker, databases, services, dashboard

# in a second terminal
make install-simulator
make run-simulator
```

Dashboard: <http://localhost:5173> · API docs: <http://localhost:8000/docs>

The credentials in `infra/env/` are for local development only.

## Project status

This is a hackathon prototype. Every module is written, but `main` does not run end to end yet. Open items:

- [ ] **Dashboard build:** move `frontend/public/index.html` to `frontend/index.html` and add `@types/d3`
- [ ] **Telemetry:** set `MQTT_TOPIC=urjanet/telemetry/#` in `infra/env/api.env`, so ingestion receives every asset
- [ ] **InfluxDB reads:** handle a single DataFrame result in `services/diagnostics/engine.py` and `services/api/services/influx_service.py`
- [ ] **Saving alerts:** use `CAST(:resolver_action AS jsonb)` in `services/diagnostics/engine.py`
- [ ] **Auth:** replace the shared-secret check with real JWT validation

## API

| Method | Path | Returns |
|---|---|---|
| GET | `/api/assets` | Assets with their latest health score |
| GET | `/api/assets/{id}/realtime` | Latest readings |
| GET | `/api/assets/{id}/history` | Readings over time |
| GET | `/api/energy-flow/live` | Nodes and edges for the flow diagram |
| GET | `/api/alerts` | Active alerts with suggested actions |
| GET | `/api/digital-twin/forecasts` | Battery time-to-empty |
| GET | `/api/system/health` | Overall system health |
| GET, POST | `/api/system/recommendation` | Read or submit an AI recommendation |

Every `/api` route needs a bearer token.

## Reinforcement learning

Two branches explore an agent that decides when to charge, discharge or buy from the grid. They are experiments and are not wired into `main` yet.

- [`RL_PPO`](../../tree/RL_PPO): PPO agent with battery ageing, EV arrivals and Indian tariffs
- [`with-rl-model`](../../tree/with-rl-model): PPO and SAC experiments on hourly Indian grid data

## Repository

| Path | What is inside |
|---|---|
| `simulator/` | Virtual solar panels, battery and EV chargers |
| `services/ingestion/` | MQTT to InfluxDB |
| `services/diagnostics/` | Health scores, alerts and forecasts |
| `services/api/` | FastAPI backend |
| `frontend/` | React and D3 dashboard |
| `infra/` | Broker, database and Grafana config |

**Read more:** [Architecture](docs/architecture.md) · [API contracts](docs/api-contracts.md) · [Datasets](docs/datasets.md) · [Operations](docs/ops-playbook.md)

## Team

Nikunj Bhatt, [Yash Oza](https://yash-oza.vercel.app) and Abhi Raval. [Project page](https://yash-oza.vercel.app/projects/urjanet/)
