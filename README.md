# Smart City Air Quality Aggregator

## Overview
Aggregates real-time air quality data from public APIs, IoT sensors, and satellite/geospatial sources. Cleans, normalizes, stores, and visualizes data with real-time alerts for threshold breaches.

## Components
- **Backend**: FastAPI (Python)
- **Frontend**: React.js
- **Database**: PostgreSQL + PostGIS
- **IoT Simulation**: Python (MQTT/HTTP)
- **Alerting**: Celery, SMTP/email
- **Orchestration**: Windsurf

## Setup
1. `docker-compose up --build`
2. Access dashboard at `http://localhost:3000`

## Data Sources
- OpenAQ
- Weather APIs
- IoT Sensors (simulated)
- Satellite/Geospatial APIs

## Features
- Real-time ingestion and normalization
- Geospatial and historical visualization
- Alerting on threshold breaches

---

## Directory Structure
- `api/` - FastAPI backend
- `dashboard/` - React frontend
- `iot_sim/` - IoT sensor simulator
- `etl/` - ETL scripts
