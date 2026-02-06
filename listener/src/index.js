const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { connectDB } = require('./db');
const { parseEncrypted, isValid } = require('./crypto');
const TimeSeries = require('./models/TimeSeries');

const PORT = process.env.PORT || 4000;
const SECRET_KEY = process.env.ENCRYPTION_KEY || 'supersecretkey12345678901234567890';

const stats = {
  totalReceived: 0,
  totalValid: 0,
  totalInvalid: 0,
  lastBatchReceived: 0,
  lastBatchValid: 0,
  lastBatchInvalid: 0
};

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok', stats }));
app.get('/api/stats', (req, res) => res.json(stats));
app.get('/api/records', async (req, res) => {
  try {
    const records = await TimeSeries.getRecent(10);
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*', methods: ['GET', 'POST'] } });

const frontendClients = new Set();

// Process incoming encrypted batch
async function processBatch(stream) {
  const msgs = stream.split('|');
  const result = { received: msgs.length, valid: 0, invalid: 0, records: [] };

  console.log(`[Listener] Processing ${msgs.length} messages...`);

  for (const encMsg of msgs) {
    if (!encMsg.trim()) continue;

    const parsed = parseEncrypted(encMsg, SECRET_KEY);
    if (!parsed) { result.invalid++; continue; }

    if (!isValid(parsed)) {
      console.log('[Listener] Invalid hash, discarding');
      result.invalid++;
      continue;
    }

    try {
      const record = { name: parsed.name, origin: parsed.origin, destination: parsed.destination };
      await TimeSeries.addRecord(record);
      result.valid++;
      result.records.push({ ...record, timestamp: new Date() });
    } catch (err) {
      console.error('[Listener] DB error:', err.message);
      result.invalid++;
    }
  }

  stats.totalReceived += result.received;
  stats.totalValid += result.valid;
  stats.totalInvalid += result.invalid;
  stats.lastBatchReceived = result.received;
  stats.lastBatchValid = result.valid;
  stats.lastBatchInvalid = result.invalid;

  console.log(`[Listener] Done: ${result.valid}/${result.received} valid`);
  return result;
}

// Broadcast to frontend clients
function broadcast(data) {
  frontendClients.forEach(client => client.emit('update', data));
}

io.on('connection', (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  socket.on('register_emitter', () => console.log(`[Socket] Emitter: ${socket.id}`));

  socket.on('register_frontend', () => {
    console.log(`[Socket] Frontend: ${socket.id}`);
    frontendClients.add(socket);
    socket.emit('stats', stats);
  });

  socket.on('data_stream', async (stream) => {
    console.log(`[Socket] Data from: ${socket.id}`);
    try {
      const result = await processBatch(stream);
      socket.emit('acknowledgment', { received: result.received, valid: result.valid, timestamp: new Date().toISOString() });
      broadcast({ type: 'batch_processed', stats: { ...stats }, newRecords: result.records, timestamp: new Date().toISOString() });
    } catch (err) {
      console.error('[Socket] Error:', err);
      socket.emit('error', { message: err.message });
    }
  });

  socket.on('disconnect', (reason) => {
    console.log(`[Socket] Disconnected: ${socket.id} - ${reason}`);
    frontendClients.delete(socket);
  });
});

async function start() {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`[Listener] Running on port ${PORT}`);
  });
}

process.on('SIGINT', () => { io.close(); server.close(); process.exit(0); });
process.on('SIGTERM', () => { io.close(); server.close(); process.exit(0); });

start();
