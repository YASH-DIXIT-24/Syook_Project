const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://yashdixitgr24_db_user:Omsairam2427@cluster0.ttutgp7.mongodb.net/timeseries?retryWrites=true&w=majority&appName=Cluster0';

async function connectDB() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('[DB] Connected');
  } catch (err) {
    console.error('[DB] Connection failed:', err.message);
    process.exit(1);
  }
}

mongoose.connection.on('disconnected', () => console.log('[DB] Disconnected'));
mongoose.connection.on('error', (err) => console.error('[DB] Error:', err));

module.exports = { connectDB, mongoose };
