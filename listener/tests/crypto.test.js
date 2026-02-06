const { createHash, decryptPayload, isValid, parseEncrypted } = require('../src/crypto');
const crypto = require('crypto');

const ALGO = 'aes-256-ctr';
const IV_LEN = 16;
const TEST_KEY = 'myTestEncryptionKey2024SecretXYZ';

function encrypt(text, key) {
  const hashedKey = crypto.createHash('sha256').update(key).digest();
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, hashedKey, iv);
  let result = cipher.update(text, 'utf8', 'hex');
  result += cipher.final('hex');
  return iv.toString('hex') + result;
}

describe('Crypto Module', () => {
  describe('createHash', () => {
    it('generates consistent hash for same input', () => {
      const obj = { name: 'Bruce Banner', origin: 'New York', destination: 'Sakaar' };
      const hash1 = createHash(obj);
      const hash2 = createHash(obj);
      expect(hash1).toBe(hash2);
      expect(hash1).toHaveLength(64);
    });

    it('generates different hash for different input', () => {
      const obj1 = { name: 'Bruce Banner', origin: 'New York', destination: 'Sakaar' };
      const obj2 = { name: 'Hulk', origin: 'Sakaar', destination: 'Asgard' };
      expect(createHash(obj1)).not.toBe(createHash(obj2));
    });
  });

  describe('encrypt/decrypt', () => {
    it('correctly decrypts encrypted message', () => {
      const original = 'Wakanda Forever!';
      const encrypted = encrypt(original, TEST_KEY);
      const decrypted = decryptPayload(encrypted, TEST_KEY);
      expect(decrypted).toBe(original);
    });

    it('handles JSON objects', () => {
      const obj = { name: 'Shuri', origin: 'Wakanda', destination: 'MIT' };
      const encrypted = encrypt(JSON.stringify(obj), TEST_KEY);
      const decrypted = JSON.parse(decryptPayload(encrypted, TEST_KEY));
      expect(decrypted).toEqual(obj);
    });

    it('produces different ciphertext for same message (random IV)', () => {
      const msg = 'I am Groot';
      const enc1 = encrypt(msg, TEST_KEY);
      const enc2 = encrypt(msg, TEST_KEY);
      expect(enc1).not.toBe(enc2);
      expect(decryptPayload(enc1, TEST_KEY)).toBe(msg);
      expect(decryptPayload(enc2, TEST_KEY)).toBe(msg);
    });
  });

  describe('isValid', () => {
    it('validates correct hash', () => {
      const msg = { name: 'Loki', origin: 'Asgard', destination: 'Sakaar' };
      const hash = createHash(msg);
      const fullMsg = { ...msg, secret_key: hash };
      expect(isValid(fullMsg)).toBe(true);
    });

    it('rejects incorrect hash', () => {
      const msg = { name: 'Loki', origin: 'Asgard', destination: 'Sakaar', secret_key: 'invalidhash123' };
      expect(isValid(msg)).toBe(false);
    });

    it('rejects tampered data', () => {
      const msg = { name: 'Thor', origin: 'Asgard', destination: 'Earth' };
      const hash = createHash(msg);
      const tampered = { name: 'Hela', origin: 'Asgard', destination: 'Earth', secret_key: hash };
      expect(isValid(tampered)).toBe(false);
    });
  });

  describe('parseEncrypted', () => {
    it('decrypts and parses valid message', () => {
      const obj = { name: 'Rocket', origin: 'Knowhere', destination: 'Xandar', secret_key: 'xyz789' };
      const encrypted = encrypt(JSON.stringify(obj), TEST_KEY);
      const result = parseEncrypted(encrypted, TEST_KEY);
      expect(result).toEqual(obj);
    });

    it('returns null for invalid input', () => {
      expect(parseEncrypted('baddata123', TEST_KEY)).toBeNull();
    });

    it('returns null for wrong key', () => {
      const obj = { name: 'Drax' };
      const encrypted = encrypt(JSON.stringify(obj), TEST_KEY);
      const result = parseEncrypted(encrypted, 'completely_different_key');
      expect(result === null || result.name !== 'Drax').toBe(true);
    });
  });

  describe('Full flow', () => {
    it('handles complete emitter -> listener flow', () => {
      const msg = { name: 'Star-Lord', origin: 'Earth', destination: 'Morag' };
      const hash = createHash(msg);
      const fullMsg = { ...msg, secret_key: hash };
      const encrypted = encrypt(JSON.stringify(fullMsg), TEST_KEY);

      const decrypted = parseEncrypted(encrypted, TEST_KEY);
      expect(isValid(decrypted)).toBe(true);
      expect(decrypted.name).toBe('Star-Lord');
      expect(decrypted.destination).toBe('Morag');
    });
  });
});
