const fs = require('fs/promises')

const addApplication = async appName => {
  const raw = await fs.readFile('./db.json', 'utf-8');
  const data = JSON.parse(raw || {
    applications: []
  });

  const id = data.applications.length + 1
  data.applications = [...data.applications, {
    id,
    name: appName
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
