const http = require('node:http')

const METHODS = ['OPTIONS', 'GET', 'POST', 'PUT', 'DELETE' ]

const parseBody = req => new Promise((resolve, reject) => {
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', () => {
    if(chunks.length > 0) {      
      const body = JSON.parse(Buffer.concat(chunks).toString());
      resolve(body)
    } else {
      resolve()
    }
  })
  req.on('error', () => reject())
})

const server = () => {
  const routes = []

  const handler = async (req, res) => {
    try {
      req.body = await parseBody(req)

      const matchedRoute = routes.find(route => {
        if(req.method === 'OPTIONS' && route.method === 'OPTIONS') return route
        if(route.method === req.method && route.route === req.url) return route
      })

      await matchedRoute.handler(req, res)
    } catch {
      res.statusCode = 404
      res.end()
    }
  }

  const app = http.createServer(handler)

  METHODS.forEach(method => {
    app[method.toLowerCase()] = (route, handler) => {
      routes.push({
        method,
        route,
        handler
      })
    }
  })

  return app
}

module.exports = server
