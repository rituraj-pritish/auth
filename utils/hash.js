const crypto = require('node:crypto')

function getHash(data) {
  const HASH_ALGORITHM = 'sha-256'
  return crypto.hash(HASH_ALGORITHM, data)
}

function compareHash(data, hash) {
  return getHash(data) === hash;
}

module.exports = {
  getHash,
  compareHash
}