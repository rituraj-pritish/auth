const http = require('node:http')

const { addApplication, insert, select } = require('./dbms.js')
const { validateEmail, validatePassword, getHash, compareHash } = require('./utils.js')

const server = http.createServer()

server.on('request', (req, res) => {
  const {url, method} = req

  const headers = {
      'Access-Control-Allow-Origin': '*',
      'access-control-allow-methods': 'GET, POST',
      'Access-Control-Allow-Headers': 'Content-Type'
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

        if(compareHash(body.password, row.password)) {
          throw {
            message: 'Wrong Credentials'
          }
        }

        res.end(JSON.stringify({data: 'signin success'}))
      } catch (error) {
        res.writeHead(400, headers)
        res.end(JSON.stringify({error}))
      }
    });
  }

  // find an efficient way to authenticate pages / routes / resources for client
  // auth state
  // store in memory for quick access, expire based on input
})

server.listen(8000)