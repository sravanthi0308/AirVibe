import requests
import pandas as pd
import psycopg2
import os

def fetch_openaq(city=None, limit=100):
    url = f"https://api.openaq.org/v2/measurements?limit={limit}"
    if city:
        url += f"&city={city}"
    resp = requests.get(url)
    return resp.json().get("results", [])

def normalize(data):
    df = pd.DataFrame(data)
    cols = ['location', 'city', 'country', 'parameter', 'value', 'unit', 'coordinates', 'date']
    df = df[[c for c in cols if c in df.columns]]
    df['latitude'] = df['coordinates'].apply(lambda x: x.get('latitude') if isinstance(x, dict) else None)
    df['longitude'] = df['coordinates'].apply(lambda x: x.get('longitude') if isinstance(x, dict) else None)
    df['timestamp'] = df['date'].apply(lambda x: x.get('utc') if isinstance(x, dict) else None)
    df = df.drop(['coordinates', 'date'], axis=1)
    return df

def store_to_db(df):
    conn = psycopg2.connect(
        dbname=os.getenv('POSTGRES_DB', 'air_quality'),
        user=os.getenv('POSTGRES_USER', 'airuser'),
        password=os.getenv('POSTGRES_PASSWORD', 'airpass'),
        host=os.getenv('POSTGRES_HOST', 'localhost'),
        port=os.getenv('POSTGRES_PORT', '5432')
    )
    cur = conn.cursor()
    cur.execute('''CREATE TABLE IF NOT EXISTS air_quality (
        location TEXT, city TEXT, country TEXT, parameter TEXT, value FLOAT, unit TEXT,
        latitude FLOAT, longitude FLOAT, timestamp TIMESTAMP
    )''')
    for _, row in df.iterrows():
        cur.execute('''INSERT INTO air_quality VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)''',
            (row.location, row.city, row.country, row.parameter, row.value, row.unit, row.latitude, row.longitude, row.timestamp))
    conn.commit()
    cur.close()
    conn.close()

def main():
    data = fetch_openaq()
    df = normalize(data)
    store_to_db(df)

if __name__ == "__main__":
    main()
