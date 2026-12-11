const ACCESS_KEY = 'veloce-access'

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY)
}

export function saveAccessToken(access) {
  if (access) {
    localStorage.setItem(ACCESS_KEY, access)
  }
}

export function clearAccessToken() {
  localStorage.removeItem(ACCESS_KEY)
}
