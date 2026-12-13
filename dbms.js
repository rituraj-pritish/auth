import fs from 'fs/promises'

export const addApplication = async appName => {
  const raw = await fs.readFile('./db.json', 'utf-8');
  const data = JSON.parse(raw);

  const id = data.applications.length + 1
  data.applications = [...data.applications, {
    id,
    name: appName
  }]
  data[id] = []

  await fs.writeFile('./db.json', JSON.stringify(data, null, 2), 'utf-8');

  return id
}

export const insert = (name, row) => {
  data[name] = [...data[name], {id: (data[name].length || 0) + 1, ...row}]
}

export const select = (name, row) => {
  return data[name].find(entry => {
    return entry.email === row.email
  }) 
}
