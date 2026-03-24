const crypto = require('crypto');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derivedKey}`;
}

function verifyPassword(plainPassword, storedValue) {
  if (!storedValue) return false;

  if (!storedValue.startsWith('scrypt$')) {
    return plainPassword === storedValue;
  }

  const [, salt, storedHash] = storedValue.split('$');
  if (!salt || !storedHash) return false;

  const computedHash = crypto.scryptSync(plainPassword, salt, 64).toString('hex');
  const storedBuffer = Buffer.from(storedHash, 'hex');
  const computedBuffer = Buffer.from(computedHash, 'hex');

  if (storedBuffer.length !== computedBuffer.length) return false;

  return crypto.timingSafeEqual(storedBuffer, computedBuffer);
}

module.exports = {
  hashPassword,
  verifyPassword
};
