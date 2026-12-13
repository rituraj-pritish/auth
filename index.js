import http from 'node:http'
import { addApplication } from './dbms.js'

const server = http.createServer()

server.on('request', (req, res) => {
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', async () => {
    const body = JSON.parse(Buffer.concat(chunks).toString());
    const id =  await addApplication(body.name)
    res.end(JSON.stringify({id}))
  });
})

server.listen(8000)