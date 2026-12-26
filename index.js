const { addApplication, insert, select } = require('./dbms.js')
const { validateEmail, validatePassword, isEmpty } = require('./utils/validation.js')
const { getHash, compareHash } = require('./utils/hash.js')
const { createToken, ACCESS_TOKEN_SECRET, ACCESS_TOKEN_EXPIRATION_TIME, REFRESH_TOKEN_EXPIRATION_TIME, REFRESH_TOKEN_SECRET, signToken, parsePayload } = require('./utils/token.js')

const server = require('@khet/gadha')

const app = server()

const headers = {
  'Access-Control-Allow-Origin': 'http://localhost:5173',
  'access-control-allow-methods': 'GET, POST',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Credentials': 'true'
}

app.options(null, (req, res) => {
  res.writeHead(204, headers)
  res.end()
})

app.post('/register', async (req, res) => {
  try {
    const id = await addApplication(req.body)
    res.end(JSON.stringify({id}))
  } catch (error) {
    res.writeHead(400)
    res.end(JSON.stringify({error}))
  }
})

app.post('/signup', async (req, res) => {
  const {body} = req
  try {
    validateEmail(body.email)
    validatePassword(body.password)

    const passwordHash = getHash(body.password)

    await insert(body.id, {
      email: body.email,
      password: passwordHash
    })

    res.writeHead(200, headers)
    res.end(JSON.stringify({data: 'signup success'})) 
  } catch (error) {
    res.writeHead(400, headers)
    res.end(JSON.stringify({error}))
  }
})

app.post('/signin', async (req, res) => {
  const {body} = req
  try {
    validateEmail(body.email)
    isEmpty(body.password, 'password') 

    const row = await select(body.id, {email: body.email})

    if(!row) {
      throw {
        message: 'Email does not exist, try signing up'
      }
    }

    if(!compareHash(body.password, row.password)) {
      throw {
        message: 'Wrong Credentials'
      }
    }

    const date = new Date()
    const tokenExpiresAt = date.getTime() + (ACCESS_TOKEN_EXPIRATION_TIME * 1000)
    const token = createToken(
      {
        userId: row.id,
        expiresAt: tokenExpiresAt
      },
      ACCESS_TOKEN_SECRET
    )

    const refreshTokenExpiresAt = date.getTime() + (REFRESH_TOKEN_EXPIRATION_TIME * 1000)
    const refreshToken = createToken(
      {
        userId: row.id,
        expiresAt: refreshTokenExpiresAt
      },
      REFRESH_TOKEN_SECRET
    )

    res.setHeader('Set-Cookie', [
      `token=${token}; Path=/; Max-Age=${ACCESS_TOKEN_EXPIRATION_TIME}; HttpOnly`,
      `refresh_token=${refreshToken}; Path=/; Max-Age=${REFRESH_TOKEN_EXPIRATION_TIME}; HttpOnly`
    ])
    res.writeHead(200, headers)
    res.end()
  } catch (error) {
    res.writeHead(400, headers)
    res.end(JSON.stringify({error: error.message}))
  }
})

app.get('/auth-state', (req, res) => {
  const cookies = req.headers.cookie?.split('; ') || []
  const accessTokenCookie = cookies?.find(cookie => cookie.startsWith('token='))
  const refreshTokenCookie = cookies?.find(cookie => cookie.startsWith('refresh_token='))

  let isAuth
  // todo: remove token if signature verification fails
  if(!accessTokenCookie && !refreshTokenCookie) {
    isAuth = false 
  } else {
    if(refreshTokenCookie && !accessTokenCookie) {
      const refreshToken = refreshTokenCookie.replace('refresh_token=', '')
      const [refreshHeader, refreshPayload, refreshSignature] = refreshToken.split('.')

      const jsonRefreshPayload = parsePayload(refreshPayload)
      const refreshSign = signToken(refreshHeader, refreshPayload, REFRESH_TOKEN_SECRET)

      if(refreshSign !== refreshSignature) {
        isAuth = false
      } else if (jsonRefreshPayload.expiresAt < new Date().getTime()) {
        isAuth = false
      } else {
        const date = new Date()
        const tokenExpiresAt = date.getTime() + (ACCESS_TOKEN_EXPIRATION_TIME * 1000)
        const token = createToken(
          {
            userId: jsonRefreshPayload.userId,
            expiresAt: tokenExpiresAt
          },
          ACCESS_TOKEN_SECRET
        )

        res.setHeader('Set-Cookie', `token=${token}; Path=/; Max-Age=${ACCESS_TOKEN_EXPIRATION_TIME}; HttpOnly`)
        isAuth = true
      }
    } else {
      const accessToken = accessTokenCookie.replace('token=', '')
      const [accessHeader, accessPayload, accessSignature] = accessToken.split('.')

      const jsonAccessPayload = parsePayload(accessPayload)
      const accessSign = signToken(accessHeader, accessPayload, ACCESS_TOKEN_SECRET)

      if(accessSign !== accessSignature) {
        isAuth = false
      } else if (jsonAccessPayload.expiresAt < new Date().getTime()) {
        isAuth = false
      } else {
        isAuth = true
      }
    }
  }

  res.writeHead(200, headers)
  res.end(JSON.stringify({
    data: {
      auth: isAuth
    }
  }))
})

app.listen(8000, () => console.log('listening...'))