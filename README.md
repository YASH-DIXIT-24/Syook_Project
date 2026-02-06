# Encrypted Timeseries

A real-time data streaming app where messages are encrypted, sent over sockets, validated, stored in MongoDB, and displayed on a live dashboard.

## How it works

```
Emitter → (encrypted data over socket) → Listener → MongoDB → Frontend
```

- **Emitter** generates 49-499 random messages every 10 seconds, encrypts them with AES-256-CTR, and sends to the listener
- **Listener** decrypts, validates the SHA-256 hash, saves valid records to MongoDB (grouped by minute), and pushes updates to the frontend
- **Frontend** shows live data + success rate via WebSocket

## Quick Start

### With Docker

```bash
docker-compose up --build
```

Open http://localhost:3000

### Without Docker

You'll need MongoDB running locally (or set `MONGO_URI` env variable).

**Terminal 1 - Listener:**
```bash
cd listener
npm install
npm run dev
```

**Terminal 2 - Emitter:**
```bash
cd emitter
npm install
npm run dev
```

**Terminal 3 - Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `ENCRYPTION_KEY` | `supersecretkey...` | Shared key for AES encryption |
| `MONGO_URI` | `mongodb://localhost:27017/timeseries` | MongoDB connection string |
| `LISTENER_URL` | `http://localhost:4000` | Where emitter connects |
| `PORT` | `4000` | Listener port |

## API

- `GET /health` - Health check
- `GET /api/stats` - Transmission stats
- `GET /api/records` - Recent records

## Testing

```bash
cd listener
npm test
```

## Project Structure

```
├── emitter/
│   └── src/
│       ├── index.js      # Socket client + message loop
│       ├── crypto.js     # Encryption helpers
│       └── data.json     # Sample data (Marvel themed)
│
├── listener/
│   └── src/
│       ├── index.js      # Express + Socket.io server
│       ├── crypto.js     # Decryption + validation
│       ├── db.js         # MongoDB connection
│       └── models/
│           └── TimeSeries.js
│
├── frontend/
│   └── src/
│       ├── App.jsx       # Main component
│       └── index.css     # Spotify-themed styles
│
└── docker-compose.yml
```

## Tech Stack

- Node.js, Express, Socket.io
- MongoDB (time-series bucket pattern)
- React + Vite
- AES-256-CTR encryption, SHA-256 hashing
