const crypto = require('node:crypto')

// 10 minutes
const ACCESS_TOKEN_EXPIRATION_TIME = 60 * 10
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET

// 30 days
const REFRESH_TOKEN_EXPIRATION_TIME = 60 * 60 * 24 * 30
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET

const signToken = (header, payload, secret) => {
  return crypto.createHmac('sha256', secret)
    .update(`${header}.${payload}`)
    .digest('base64')
}

const createToken = (tokenPayload, secret) => {
  const header = Buffer.from(JSON.stringify({
    alg: 'sha256', typ: 'JWT'
  })).toString('base64')

  const payload = Buffer.from(JSON.stringify(tokenPayload)).toString('base64')

  const signature = signToken(header, payload, secret)

  return `${header}.${payload}.${signature}`
}

const parsePayload = (payloadString) => {
  return JSON.parse(Buffer.from(payloadString, 'base64').toString())
}

module.exports = {
  createToken,
  signToken,
  parsePayload,
  ACCESS_TOKEN_SECRET,
  ACCESS_TOKEN_EXPIRATION_TIME,
  REFRESH_TOKEN_SECRET,
  REFRESH_TOKEN_EXPIRATION_TIME
}