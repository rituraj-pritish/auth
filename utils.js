const crypto = require('node:crypto')

const ERROR_MESSAGE_PROPERTY = 'message'
const ERROR_FIELD_PROPERTY = 'field'

function capitalizeFirstLetter(string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}

function throwValidationError(field, message) {
  throw {
    [ERROR_MESSAGE_PROPERTY]: `${capitalizeFirstLetter(field)} ${message}`,
    [ERROR_FIELD_PROPERTY]: field
  }
}

function isEmpty(value, field) {
  if(!value || value.trim().length === 0) {
    throwValidationError(field, 'cannot be empty')
  }
}

function isValidEmail(value) {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/i
  if(!emailRegex.test(value)) {
    throwValidationError('email', 'is not valid')
  }
}

function includesSpaces(value, field) {
  if(value.includes(' ')) {
    throwValidationError(field, 'cannot contain space')
  }
}

function hasMinLength(value, length, field) {
  if(value.length < length) {
    throwValidationError(field, `must be minimum ${length} characters`)
  }
}

function validateEmail(email) {
  isEmpty(email, 'email')
  isValidEmail(email)
}

function validatePassword(password) {
  isEmpty(password, 'password') 
  includesSpaces(password, 'password')
  hasMinLength(password, 8, 'password')
}

function getHash(data) {
  const HASH_ALGORITHM = 'sha-256'
  return crypto.hash(HASH_ALGORITHM, data)
}

function compareHash(data, hash) {
  return getHash(data) === hash;
}

module.exports = {
  validateEmail,
  validatePassword,
  getHash,
  compareHash
}