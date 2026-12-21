const assert = require('node:assert/strict')
const {after, describe, it, before} = require('node:test')
const {once} = require('node:events')

const PORT = 9000

const server = require('../server.js')

describe('server api', () => {
  let app

  before(async () => {
    app = server()
    app.listen(PORT)
    await once(app, 'listening')
  })

  after(() => {
    app.close()
  })

  it('attaches post handler to specified endpoint, parse body and attaches to req.body', async () => {
    const body = {
      name: 'post test'
    }

    app.post('/post-test', async (req, res) => {
      res.end(JSON.stringify(req.body))
    })

    const response = await fetch(`http://localhost:${PORT}/post-test`, {
      method: 'post',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify(body)
    })

    assert.equal(response.ok, true)

    const data = await response.json()

    assert.deepEqual(data, body)
  })

  it('returns error on endpoint not found', async () => {
    const response = await fetch(`http://localhost:${PORT}/get-test`)
    assert.equal(response.status, 404)
  })
})