from fastapi import FastAPI, BackgroundTasks
from pydantic import BaseModel
from typing import List, Optional
import requests
import pandas as pd
import os
import urllib3
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

app = FastAPI()

# In-memory storage for IoT data and alerts
IOT_DATA = []
ALERTS = []
EMAIL_SUBSCRIBERS = []

class AirQualityData(BaseModel):
    location: str
    city: str
    country: str
    parameter: str
    value: float
    unit: str
    latitude: float
    longitude: float
    timestamp: str

THRESHOLDS = {
    "pm25": 100.0,  # Example threshold for PM2.5
    "pm10": 150.0,
    "no2": 200.0,
    "o3": 180.0
}

import smtplib
from email.mime.text import MIMEText

def send_email_alert(subject, body):
    # Configure your SMTP server here
    SMTP_SERVER = 'smtp.gmail.com'
    SMTP_PORT = 587
    SMTP_USER = os.getenv('SMTP_USER', 'your_email@gmail.com')
    SMTP_PASS = os.getenv('SMTP_PASS', 'your_password')
    if not EMAIL_SUBSCRIBERS:
        return
    msg = MIMEText(body)
    msg['Subject'] = subject
    msg['From'] = SMTP_USER
    msg['To'] = ', '.join(EMAIL_SUBSCRIBERS)
    try:
        with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASS)
            server.sendmail(SMTP_USER, EMAIL_SUBSCRIBERS, msg.as_string())
    except Exception as e:
        print(f"Failed to send email: {e}")

def check_for_alert(data: AirQualityData):
    param = data.parameter.lower()
    if param in THRESHOLDS and data.value > THRESHOLDS[param]:
        alert_msg = f"ALERT: {param.upper()} level {data.value} at {data.city} ({data.location}) exceeds threshold {THRESHOLDS[param]}!"
        print(alert_msg)
        ALERTS.append({"message": alert_msg, "data": data.dict()})
        send_email_alert(
            subject="Air Quality Alert!",
            body=alert_msg
        )

@app.get("/health")
def health():
    return {"status": "ok"}

from fastapi import HTTPException

@app.get("/aqi/openaq", response_model=List[AirQualityData])
def get_openaq_data(city: Optional[str] = None, background_tasks: BackgroundTasks = None):
    url = f"https://api.openaq.org/v3/measurements?limit=10"
    if city:
        url += f"&city={city}"
    try:
        resp = requests.get(url, timeout=10, verify=False)
        resp.raise_for_status()
        data = resp.json().get("results", [])
        results = []
        for d in data:
            # OpenAQ v3: geometry.coordinates is [longitude, latitude]
            coords = d.get("geometry", {}).get("coordinates", [0, 0])
            aq = AirQualityData(
                location=d.get("location", ""),
                city=d.get("city", ""),
                country=d.get("country", ""),
                parameter=d.get("parameter", ""),
                value=d.get("value", 0),
                unit=d.get("unit", ""),
                latitude=coords[1] if len(coords) > 1 else 0,
                longitude=coords[0] if len(coords) > 0 else 0,
                timestamp=d.get("date", {}).get("utc", d.get("date", {}).get("utc", ""))
            )
            results.append(aq)
            if background_tasks:
                background_tasks.add_task(check_for_alert, aq)
        return results
    except Exception as e:
        print(f"[ERROR] Failed to fetch/process OpenAQ data: {e}")
        # --- MOCK DATA FALLBACK ---
        mock_data = [
            AirQualityData(
                location="MockSensor-Delhi",
                city="Delhi",
                country="IN",
                parameter="pm25",
                value=150,
                unit="µg/m³",
                latitude=28.6139,
                longitude=77.2090,
                timestamp="2025-08-08T08:00:00Z"
            ),
            AirQualityData(
                location="MockSensor-London",
                city="London",
                country="GB",
                parameter="pm10",
                value=90,
                unit="µg/m³",
                latitude=51.5074,
                longitude=-0.1278,
                timestamp="2025-08-08T08:00:00Z"
            ),
            AirQualityData(
                location="MockSensor-Paris",
                city="Paris",
                country="FR",
                parameter="no2",
                value=110,
                unit="µg/m³",
                latitude=48.8566,
                longitude=2.3522,
                timestamp="2025-08-08T08:00:00Z"
            ),
            AirQualityData(
                location="MockSensor-Beijing",
                city="Beijing",
                country="CN",
                parameter="pm25",
                value=200,
                unit="µg/m³",
                latitude=39.9042,
                longitude=116.4074,
                timestamp="2025-08-08T08:00:00Z"
            ),
            AirQualityData(
                location="MockSensor-NewYork",
                city="New York",
                country="US",
                parameter="o3",
                value=75,
                unit="µg/m³",
                latitude=40.7128,
                longitude=-74.0060,
                timestamp="2025-08-08T08:00:00Z"
            ),
            AirQualityData(
                location="MockSensor-Tokyo",
                city="Tokyo",
                country="JP",
                parameter="pm10",
                value=65,
                unit="µg/m³",
                latitude=35.6895,
                longitude=139.6917,
                timestamp="2025-08-08T08:00:00Z"
            ),
            AirQualityData(
                location="MockSensor-Sydney",
                city="Sydney",
                country="AU",
                parameter="no2",
                value=40,
                unit="µg/m³",
                latitude=-33.8688,
                longitude=151.2093,
                timestamp="2025-08-08T08:00:00Z"
            ),
            AirQualityData(
                location="MockSensor-CapeTown",
                city="Cape Town",
                country="ZA",
                parameter="pm25",
                value=55,
                unit="µg/m³",
                latitude=-33.9249,
                longitude=18.4241,
                timestamp="2025-08-08T08:00:00Z"
            )
        ]
        print("[INFO] Returning mock air quality data.")
        return mock_data

@app.post("/iot/data")
def ingest_iot_data(data: AirQualityData, background_tasks: BackgroundTasks):
    IOT_DATA.append(data.dict())
    background_tasks.add_task(check_for_alert, data)
    return {"status": "received"}

@app.get("/alerts")
def get_alerts():
    return ALERTS

@app.get("/smtp_status")
def smtp_status():
    smtp_user = os.getenv('SMTP_USER')
    smtp_pass = os.getenv('SMTP_PASS')
    return {
        "SMTP_USER": bool(smtp_user),
        "SMTP_PASS": bool(smtp_pass),
        "configured": bool(smtp_user and smtp_pass)
    }

@app.post("/subscribe")
def subscribe_email(sub: dict):
    email = sub.get('email')
    if email and email not in EMAIL_SUBSCRIBERS:
        EMAIL_SUBSCRIBERS.append(email)
        return {"status": "subscribed"}
    return {"status": "failed"}
