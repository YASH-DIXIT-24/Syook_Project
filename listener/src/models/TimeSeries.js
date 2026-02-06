const mongoose = require('mongoose');

const RecordSchema = new mongoose.Schema({
  name: { type: String, required: true },
  origin: { type: String, required: true },
  destination: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
}, { _id: false });

const TimeSeriesSchema = new mongoose.Schema({
  minute: { type: Date, required: true, unique: true, index: true },
  records: [RecordSchema],
  count: { type: Number, default: 0 }
}, { timestamps: true });

TimeSeriesSchema.index({ minute: -1 });

// Get minute key (truncate seconds)
TimeSeriesSchema.statics.getMinuteKey = function(date = new Date()) {
  const d = new Date(date);
  d.setSeconds(0, 0);
  return d;
};

// Add record to current minute bucket
TimeSeriesSchema.statics.addRecord = async function(record) {
  const minuteKey = this.getMinuteKey();
  return this.findOneAndUpdate(
    { minute: minuteKey },
    { $push: { records: { ...record, timestamp: new Date() } }, $inc: { count: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

// Get recent minute buckets
TimeSeriesSchema.statics.getRecent = async function(limit = 10) {
  return this.find().sort({ minute: -1 }).limit(limit).lean();
};

module.exports = mongoose.model('TimeSeries', TimeSeriesSchema);
