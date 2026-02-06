import { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import './App.css';

const LISTENER_URL = import.meta.env.VITE_LISTENER_URL || 'http://localhost:4000';

function App() {
  const [connected, setConnected] = useState(false);
  const [stats, setStats] = useState({
    totalReceived: 0,
    totalValid: 0,
    totalInvalid: 0,
    lastBatchReceived: 0,
    lastBatchValid: 0,
    lastBatchInvalid: 0
  });
  const [records, setRecords] = useState([]);
  const [socket, setSocket] = useState(null);

  const successRate = stats.totalReceived > 0 
    ? ((stats.totalValid / stats.totalReceived) * 100).toFixed(1)
    : 0;

  useEffect(() => {
    console.log('[Frontend] Connecting to:', LISTENER_URL);
    
    const newSocket = io(LISTENER_URL, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('[Frontend] Connected to listener');
      setConnected(true);
      newSocket.emit('register_frontend');
    });

    newSocket.on('disconnect', (reason) => {
      console.log('[Frontend] Disconnected:', reason);
      setConnected(false);
    });

    newSocket.on('stats', (data) => {
      console.log('[Frontend] Received initial stats:', data);
      setStats(data);
    });

    newSocket.on('update', (data) => {
      console.log('[Frontend] Received update:', data);
      
      if (data.stats) {
        setStats(data.stats);
      }
      
      if (data.newRecords && data.newRecords.length > 0) {
        setRecords(prev => {
          const updated = [...data.newRecords.map(r => ({ ...r, isNew: true })), ...prev];
          return updated.slice(0, 100);
        });
        
        setTimeout(() => {
          setRecords(prev => prev.map(r => ({ ...r, isNew: false })));
        }, 2000);
      }
    });

    newSocket.on('connect_error', (error) => {
      console.error('[Frontend] Connection error:', error.message);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  useEffect(() => {
    const fetchRecords = async () => {
      try {
        const response = await fetch(`${LISTENER_URL}/api/records`);
        const data = await response.json();
        
        const flatRecords = data.flatMap(doc => 
          doc.records.map(r => ({
            ...r,
            timestamp: r.timestamp || doc.minute
          }))
        ).slice(0, 100);
        
        setRecords(flatRecords);
      } catch (error) {
        console.error('[Frontend] Failed to fetch records:', error);
      }
    };

    fetchRecords();
  }, []);

  const formatTime = (timestamp) => {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Encrypted Timeseries</h1>
        <p>Your real-time data stream, always in sync</p>
        <div className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
          <span className={`status-dot ${connected ? 'connected' : 'disconnected'}`}></span>
          {connected ? 'Connected' : 'Offline'}
        </div>
      </header>

      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-label">Total Received</div>
          <div className="stat-value">{stats.totalReceived.toLocaleString()}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Valid Messages</div>
          <div className="stat-value">{stats.totalValid.toLocaleString()}</div>
        </div>
        <div className="stat-card accent">
          <div className="stat-label">Invalid Messages</div>
          <div className="stat-value">{stats.totalInvalid.toLocaleString()}</div>
        </div>
        <div className="stat-card primary">
          <div className="stat-label">Last Batch</div>
          <div className="stat-value">{stats.lastBatchValid}/{stats.lastBatchReceived}</div>
        </div>
      </div>

      <div className="success-rate-container">
        <div className="success-rate-header">
          <h3>Success Rate</h3>
          <span className="success-rate-value">{successRate}%</span>
        </div>
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${successRate}%` }}
          ></div>
        </div>
      </div>

      <div className="records-section">
        <div className="records-header">
          <h2>Live Records</h2>
          <div className="live-indicator">
            <span className="live-dot"></span>
            LIVE
          </div>
        </div>
        
        <div className="records-container">
          {records.length > 0 ? (
            <table className="records-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Origin</th>
                  <th>Destination</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record, index) => (
                  <tr key={`${record.timestamp}-${index}`} className={record.isNew ? 'new-record' : ''}>
                    <td>{record.name}</td>
                    <td><span className="badge badge-origin">{record.origin}</span></td>
                    <td><span className="badge badge-destination">{record.destination}</span></td>
                    <td>{formatTime(record.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3>Waiting for data...</h3>
              <p>Records will appear here once the emitter starts sending data</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
