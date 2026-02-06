const crypto = require('crypto');

const ALGO = 'aes-256-ctr';
const IV_LEN = 16;

// Generate SHA-256 hash
function createHash(payload) {
  const { name, origin, destination } = payload;
  const str = JSON.stringify({ name, origin, destination });
  return crypto.createHash('sha256').update(str).digest('hex');
}

// Encrypt using AES-256-CTR
function encryptPayload(text, key) {
  const hashedKey = crypto.createHash('sha256').update(key).digest();
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, hashedKey, iv);
  
  let result = cipher.update(text, 'utf8', 'hex');
  result += cipher.final('hex');
  
  return iv.toString('hex') + result;
}

// Add hash and encrypt the message
function buildEncryptedMsg(msg, key) {
  const hash = createHash(msg);
  const fullMsg = { ...msg, secret_key: hash };
  return encryptPayload(JSON.stringify(fullMsg), key);
}

module.exports = { createHash, encryptPayload, buildEncryptedMsg };
