const crypto = require('crypto');

const ALGO = 'aes-256-ctr';
const IV_LEN = 16;

// Generate SHA-256 hash
function createHash(payload) {
  const { name, origin, destination } = payload;
  const str = JSON.stringify({ name, origin, destination });
  return crypto.createHash('sha256').update(str).digest('hex');
}

// Decrypt using AES-256-CTR
function decryptPayload(encryptedHex, key) {
  const hashedKey = crypto.createHash('sha256').update(key).digest();
  const iv = Buffer.from(encryptedHex.slice(0, IV_LEN * 2), 'hex');
  const text = encryptedHex.slice(IV_LEN * 2);
  
  const decipher = crypto.createDecipheriv(ALGO, hashedKey, iv);
  let result = decipher.update(text, 'hex', 'utf8');
  result += decipher.final('utf8');
  
  return result;
}

// Check if secret_key matches
function isValid(msg) {
  const expected = createHash(msg);
  return msg.secret_key === expected;
}

// Decrypt and parse JSON
function parseEncrypted(encryptedMsg, key) {
  try {
    const decrypted = decryptPayload(encryptedMsg, key);
    return JSON.parse(decrypted);
  } catch (err) {
    console.error('[Crypto] Failed:', err.message);
    return null;
  }
}

module.exports = { createHash, decryptPayload, isValid, parseEncrypted };
