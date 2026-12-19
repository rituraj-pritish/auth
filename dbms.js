const fs = require('fs/promises')
const crypto = require('node:crypto')

const addApplication = async details => {
  const raw = await fs.readFile('./db.json', 'utf-8');
  const data = JSON.parse(raw);

  // todo: move this logic to route handler
  const doesEmailAlreadyExist = (data.applications || [])
    .find(({email}) => email === details.email)

  if(doesEmailAlreadyExist) {
    throw {
      message: 'Email already associated with an application'
    }
  }

  const id = crypto.randomUUID({
    disableEntropyCache: true
  })
  
  data.applications = [...(data.applications || []), {
    id,
    name: details.name,
    email: details.email
  }]
  data[id] = []

  await fs.writeFile('./db.json', JSON.stringify(data, null, 2), 'utf-8');

  return id
}

const insert = async (id, row) => {
  const raw = await fs.readFile('./db.json', 'utf-8');
  const data = JSON.parse(raw);

  const rowId = (data[id].length || 0) + 1
  const entry = {id: rowId, ...row}
  data[id] = [...data[id], entry]

  await fs.writeFile('./db.json', JSON.stringify(data, null, 2), 'utf-8');
  return entry
}

const select = async (id, row) => {
  const raw = await fs.readFile('./db.json', 'utf-8');
  const data = JSON.parse(raw);

  const selection = data[id].find(entry => {
    return entry.email === row.email
  }) 

  return selection
}

module.exports = {
  addApplication,
  insert,
  select
}
