export function read(key: string) {
  try {
    return localStorage.getItem('macallan.' + key)
  } catch {
    return null
  }
}
export function write(key: string, value: string) {
  try {
    localStorage.setItem('macallan.' + key, value)
    return true
  } catch {
    return false
  }
}
