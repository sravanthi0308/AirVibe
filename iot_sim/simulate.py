import time
import random
import requests

API_ENDPOINT = "http://api:8000/aqi/openaq"  # Simulate sending data to backend API

CITIES = ["Delhi", "London", "New York", "Beijing", "Paris"]
PARAMS = ["pm25", "pm10", "no2", "o3"]

while True:
    city = random.choice(CITIES)
    param = random.choice(PARAMS)
    value = round(random.uniform(10, 300), 2)
    data = {
        "location": f"SimSensor-{city}",
        "city": city,
        "country": "SimCountry",
        "parameter": param,
        "value": value,
        "unit": "µg/m³",
        "latitude": round(random.uniform(-90, 90), 4),
        "longitude": round(random.uniform(-180, 180), 4),
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    }
    # Here, you would POST to a dedicated IoT endpoint (not implemented in main.py yet)
    print(f"Simulated IoT data: {data}")
    time.sleep(5)
