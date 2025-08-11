import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

const markerIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import 'leaflet/dist/leaflet.css';

function App() {
  // Login state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');

  // Handle login
  const handleLogin = (e) => {
    e.preventDefault();
    if (loginUser === 'admin' && loginPass === 'admin123') {
      setIsLoggedIn(true);
      setLoginError('');
    } else {
      setLoginError('Invalid username or password');
    }
  }
  const [city, setCity] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [email, setEmail] = useState('');
  const [subMsg, setSubMsg] = useState('');
  const [allAqData, setAllAqData] = useState([]); // Store all data for client-side filtering

  // Animation helper for alerts
  const [alertAnimKey, setAlertAnimKey] = useState(0);
  useEffect(() => { setAlertAnimKey(prev => prev + 1); }, [alerts]);

  // Fetch air quality data (all cities)
  useEffect(() => {
    axios.get(`/aqi/openaq`)
      .then(res => {
        setAllAqData(res.data);
      })
      .catch(() => setAllAqData([]));
  }, []);

  // Filtered data for map and chart
  const aqData = city
    ? allAqData.filter(d => d.city && d.city.toLowerCase().includes(city.toLowerCase()))
    : allAqData;


  // Poll for alerts every 10 seconds
  useEffect(() => {
    const fetchAlerts = () => {
      axios.get('/alerts').then(res => setAlerts(res.data)).catch(() => setAlerts([]));
    };
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 10000);
    return () => clearInterval(interval);
  }, []);

  // Handle email subscription
  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email) return;
    axios.post('/subscribe', { email })
      .then(() => {
        setSubMsg('Subscribed!');
        setEmail('');
      })
      .catch(() => setSubMsg('Subscription failed.'));
  };

  if (!isLoggedIn) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #5ee7df 0%, #b490ca 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Segoe UI, Arial, sans-serif' }}>
        <form onSubmit={handleLogin} style={{ background: 'rgba(255,255,255,0.97)', borderRadius: 18, boxShadow: '0 4px 32px #4158d077', padding: 40, minWidth: 340, display: 'flex', flexDirection: 'column', alignItems: 'center', animation: 'fadein 1.2s' }}>
          <h2 style={{ color: '#4158d0', marginBottom: 18, letterSpacing: 2, fontWeight: 700 }}>AirVibe Login</h2>
          <input placeholder="Username" value={loginUser} onChange={e => setLoginUser(e.target.value)} style={{ marginBottom: 16, padding: '10px 16px', borderRadius: 8, border: '1px solid #c850c0', fontSize: 16, width: '100%', outline: 'none', transition: 'border 0.2s' }} />
          <input placeholder="Password" type="password" value={loginPass} onChange={e => setLoginPass(e.target.value)} style={{ marginBottom: 16, padding: '10px 16px', borderRadius: 8, border: '1px solid #c850c0', fontSize: 16, width: '100%', outline: 'none', transition: 'border 0.2s' }} />
          <button type="submit" style={{ background: 'linear-gradient(90deg,#4158d0,#c850c0)', color: 'white', border: 'none', borderRadius: 8, padding: '10px 28px', fontWeight: 600, fontSize: 17, cursor: 'pointer', boxShadow: '0 2px 8px #c850c022', transition: 'background 0.2s', marginBottom: 10 }}>Login</button>
          {loginError && <div style={{ color: '#d7263d', fontWeight: 600, marginTop: 8 }}>{loginError}</div>}
          <style>{`
            @keyframes fadein { from { opacity: 0; transform: translateY(24px);} to { opacity: 1; transform: none; } }
            input:focus, button:focus { outline: 2px solid #ffcc70; }
            button:hover { filter: brightness(1.13); }
          `}</style>
        </form>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #5ee7df 0%, #b490ca 100%)', fontFamily: 'Segoe UI, Arial, sans-serif' }}>
      {/* Navbar */}
      <nav style={{ background: 'linear-gradient(90deg, #4158d0 0%, #c850c0 46%, #ffcc70 100%)', color: 'white', padding: '18px 0', marginBottom: 32, boxShadow: '0 2px 16px rgba(0,0,0,0.08)' }}>
        <h1 style={{ textAlign: 'center', letterSpacing: 2, fontWeight: 700, fontSize: 32, margin: 0, textShadow: '1px 2px 8px #3333' }}>
          AirVibe <span style={{fontWeight:400, fontSize:20, letterSpacing:1}}>Smart City Air Quality</span>
        </h1>
      </nav>

      {/* Alerts Section */}
      <div style={{ maxWidth: 900, margin: '0 auto 18px auto', padding: 0 }}>
        <div style={{ background: 'rgba(255,255,255,0.9)', borderRadius: 16, boxShadow: '0 2px 16px #aee8f0', padding: 24, marginBottom: 24, borderLeft: '8px solid #c850c0', transition: 'box-shadow 0.3s' }}>
          <h3 style={{marginTop:0, color:'#c850c0', letterSpacing:1}}>Active Alerts</h3>
          <div key={alertAnimKey} style={{minHeight: 32, transition: 'all 0.6s'}}>
            {alerts.length === 0 ? <div style={{color:'#888'}}>No alerts.</div> : (
              <ul style={{paddingLeft:18, margin:0}}>
                {alerts.slice(-5).reverse().map((alert, idx) => (
                  <li key={idx} style={{ color: '#d7263d', marginBottom: 8, fontWeight: 600, fontSize: 16, letterSpacing: 1, opacity: 0.95, animation: `fadein 0.7s ${idx*0.12}s both` }}>
                    <span role="img" aria-label="alert">⚠️</span> {alert.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Card for Subscription and Filter */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, marginBottom: 24 }}>
          <div style={{ flex: 1, minWidth: 260, background: 'rgba(255,255,255,0.95)', borderRadius: 16, boxShadow: '0 2px 12px #b490ca33', padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', transition: 'box-shadow 0.3s' }}>
            <form onSubmit={handleSubscribe} style={{ width: '100%' }}>
              <label style={{ fontWeight: 600, color: '#4158d0', fontSize: 15 }}>Subscribe for Email Alerts:</label>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@email.com" style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid #c850c0', fontSize: 15, outline: 'none', transition: 'border 0.2s' }} />
                <button type="submit" style={{ background: 'linear-gradient(90deg,#4158d0,#c850c0)', color: 'white', border: 'none', borderRadius: 8, padding: '8px 18px', fontWeight: 600, fontSize: 15, cursor: 'pointer', boxShadow: '0 2px 8px #c850c022', transition: 'background 0.2s' }}>Subscribe</button>
              </div>
              {subMsg && <div style={{ color: subMsg === 'Subscribed!' ? '#2ecc40' : '#d7263d', marginTop: 10, fontWeight: 600 }}>{subMsg}</div>}
            </form>
          </div>
          <div style={{ flex: 1, minWidth: 200, background: 'rgba(255,255,255,0.95)', borderRadius: 16, boxShadow: '0 2px 12px #b490ca33', padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', transition: 'box-shadow 0.3s' }}>
            <label style={{ fontWeight: 600, color: '#4158d0', fontSize: 15 }}>Filter by city:</label>
            <input placeholder="Type city name..." value={city} onChange={e => setCity(e.target.value)} style={{ width: '100%', marginTop: 8, padding: '8px 12px', borderRadius: 8, border: '1px solid #c850c0', fontSize: 15, outline: 'none', transition: 'border 0.2s' }} />
          </div>
        </div>

        {/* Map Card */}
        <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 16, boxShadow: '0 2px 16px #4158d033', padding: 16, marginBottom: 32, transition: 'box-shadow 0.3s' }}>
          <h3 style={{marginTop:0, color:'#4158d0', letterSpacing:1}}>Air Quality Map</h3>
          <div style={{ height: 430, borderRadius: 12, overflow: 'hidden', boxShadow: '0 2px 8px #b490ca33', marginBottom: 8 }}>
            <MapContainer center={[20, 77]} zoom={2} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {aqData.map((d, idx) => (
                <Marker key={idx} position={[d.latitude, d.longitude]} icon={markerIcon}>
                  <Popup>
                    <b style={{fontSize:18}}>{d.city}</b><br/>
                    <b>{d.parameter.toUpperCase()}</b>: <span style={{color: d.value > 100 ? '#d7263d' : '#4158d0', fontWeight:600}}>{d.value} {d.unit}</span><br/>
                    <span style={{fontSize:13, color:'#888'}}>{d.timestamp}</span>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>

        {/* Chart Card */}
        <div style={{ background: 'rgba(255,255,255,0.96)', borderRadius: 16, boxShadow: '0 2px 16px #4158d033', padding: 24, marginBottom: 32, transition: 'box-shadow 0.3s' }}>
          <h3 style={{marginTop:0, color:'#c850c0', letterSpacing:1}}>Recent Measurements</h3>
          <LineChart width={800} height={300} data={aqData} style={{margin:'0 auto', display:'block'}}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="timestamp" hide={aqData.length > 10} />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="value" stroke="#c850c0" strokeWidth={3} dot={{r:6, stroke:'#4158d0', strokeWidth:2, fill:'#ffcc70'}} activeDot={{r:8}} animationDuration={700}/>
          </LineChart>
        </div>
      </div>

      {/* Footer */}
      <footer style={{ textAlign: 'center', color: '#fff', background: 'linear-gradient(90deg, #4158d0 0%, #c850c0 46%, #ffcc70 100%)', padding: 16, fontSize: 16, letterSpacing:1, marginTop:32 }}>
        Made with <span style={{color:'#d7263d'}}>❤</span> for Smart Cities &amp; Clean Air | <b>AirVibe</b> &copy; 2025
      </footer>

      {/* Animations */}
      <style>{`
        @keyframes fadein { from { opacity: 0; transform: translateY(16px);} to { opacity: 1; transform: none; } }
        input:focus, button:focus { outline: 2px solid #ffcc70; }
        button:hover { filter: brightness(1.13); }
        .leaflet-container { border-radius: 12px; }
      `}</style>
    </div>
  );
}

export default App;
