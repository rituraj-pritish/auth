const http = require('node:http')

const { addApplication, insert, select } = require('./dbms.js')
const { validateEmail, validatePassword, getHash, compareHash } = require('./utils.js')
const { createToken, ACCESS_TOKEN_SECRET, ACCESS_TOKEN_EXPIRATION_TIME, REFRESH_TOKEN_EXPIRATION_TIME, REFRESH_TOKEN_SECRET, signToken } = require('./token.js')

const server = http.createServer()

server.on('request', (req, res) => {
  const {url, method} = req

  const headers = {
      'Access-Control-Allow-Origin': 'http://localhost:5173',
      'access-control-allow-methods': 'GET, POST',
      'Access-Control-Allow-Headers': 'content-type',
      'Access-Control-Allow-Credentials': 'true'
    }

  if(method === 'OPTIONS') {
    res.writeHead(204, headers)
    res.end()
  }

  // register
  if(url === '/register' && method === 'POST') {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', async () => {
      const body = JSON.parse(Buffer.concat(chunks).toString());

      try {
        const id =  await addApplication(body)
        res.end(JSON.stringify({id}))
      } catch (error) {
        res.writeHead(400)
        res.end(JSON.stringify({error}))
      }
    });
  }

  // signup
  if(url === '/signup' && method === 'POST') {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', async () => {
      const body = JSON.parse(Buffer.concat(chunks).toString());

      try {
        validateEmail(body.email)
        validatePassword(body.password)

        const passwordHash = getHash(body.password)

        const row = await insert(body.id, {
          email: body.email,
          password: passwordHash
        })

        res.writeHead(200, headers)
        res.end(JSON.stringify({data: 'signup success'})) 
      } catch (error) {
        res.writeHead(400, headers)
        res.end(JSON.stringify({error}))
      }
    });
  }

  // signin
  if(url === '/signin' && method === 'POST') {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', async () => {
      const body = JSON.parse(Buffer.concat(chunks).toString());

      try {
        validateEmail(body.email)
        validatePassword(body.password)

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
        res.end(JSON.stringify({error}))
      }
    });
  }

  if(url === '/auth-state' && method === 'GET') {
    const cookies = req.headers.cookie?.split('; ') || []
    const accessTokenCookie = cookies?.find(cookie => cookie.startsWith('token='))
    const refreshTokenCookie = cookies?.find(cookie => cookie.startsWith('refresh_token='))
    
    let isAuth
    
    if(cookies.length === 0 || !accessTokenCookie) {
      isAuth = false 
    } else {
      const accessToken = accessTokenCookie.replace('token=', '')
      const [accessHeader, accessPayload, accessSignature] = accessToken.split('.')

      const jsonAccessPayload = JSON.parse(Buffer.from(accessPayload, 'base64').toString())
      const accessSign = signToken(accessHeader, accessPayload, ACCESS_TOKEN_SECRET)

      if(accessSign !== accessSignature) {
        isAuth = false
      } else {
        if(jsonAccessPayload.expiresAt < new Date().getTime()) {
          const refreshToken = refreshTokenCookie.replace('refresh_token=', '')
          const [refreshHeader, refreshPayload, refreshSignature] = refreshToken.split('.')

          const jsonRefreshPayload = JSON.parse(Buffer.from(refreshPayload, 'base64').toString())
          const refreshSign = signToken(refreshHeader, refreshPayload, REFRESH_TOKEN_SECRET)
          
          if(refreshSign !== refreshSignature) {
            isAuth = false
          } else {
            if(jsonRefreshPayload.expiresAt < new Date().getTime()) {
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
          }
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
  }
})

server.listen(8000)