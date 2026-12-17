export const signup = async (body) => {
  return fetch('/signup', {
    method: 'post',
    headers: {
      'content-type': 'application/json'
    },
    body: JSON.stringify(body)
  })
}

export const signin = async () => {
  return fetch('/signin', {
    method: 'post',
    headers: {
      'content-type': 'application/json'
    },
    body: JSON.stringify(body)
  })
}
