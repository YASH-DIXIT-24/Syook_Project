const { io } = require('socket.io-client');
const { buildEncryptedMsg } = require('./crypto');
const sampleData = require('./data.json');

const SERVER_URL = process.env.LISTENER_URL || 'http://localhost:4000';
const SECRET_KEY = process.env.ENCRYPTION_KEY || 'supersecretkey12345678901234567890';
const INTERVAL_MS = 10000;

console.log(`[Emitter] Connecting to: ${SERVER_URL}`);

const socket = io(SERVER_URL, {
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getCount() {
  return Math.floor(Math.random() * (499 - 49 + 1)) + 49;
}

// Build batch of encrypted messages
function buildBatch() {
  const count = getCount();
  const batch = [];

  console.log(`[Emitter] Building ${count} messages...`);

  for (let i = 0; i < count; i++) {
    const msg = {
      name: pickRandom(sampleData.names),
      origin: pickRandom(sampleData.origins),
      destination: pickRandom(sampleData.destinations),
    };
    batch.push(buildEncryptedMsg(msg, SECRET_KEY));
  }

  return batch.join('|');
}

// Push data to listener
function sendData() {
  if (!socket.connected) {
    console.log('[Emitter] Not connected, skipping...');
    return;
  }

  const payload = buildBatch();
  socket.emit('data_stream', payload);
  console.log(`[Emitter] Sent ${payload.split('|').length} messages`);
}

socket.on('connect', () => {
  console.log('[Emitter] Connected');
  sendData();
});

socket.on('disconnect', (reason) => {
  console.log(`[Emitter] Disconnected: ${reason}`);
});

socket.on('connect_error', (err) => {
  console.log(`[Emitter] Error: ${err.message}`);
});

socket.on('acknowledgment', (res) => {
  console.log(`[Emitter] Ack: ${res.valid}/${res.received} valid`);
});

setInterval(sendData, INTERVAL_MS);

process.on('SIGINT', () => {
  socket.disconnect();
  process.exit(0);
});

process.on('SIGTERM', () => {
  socket.disconnect();
  process.exit(0);
});
