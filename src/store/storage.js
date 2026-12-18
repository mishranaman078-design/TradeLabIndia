// All saving/loading uses localStorage. Each demo account has its own separate data key.
// NOTE: this is a classroom demo. Passwords are only lightly scrambled and never leave this browser.
// Do not use a real password here.
import { createUserData } from './engine.js'

const K_USERS = 'tradelab.users.v1'
const K_SESSION = 'tradelab.session.v1'
const dataKey = (email) => `tradelab.data.v1.${email}`

const memory = new Map() // fallback if localStorage is blocked (private mode)
function read(key, fallback) {
  try {
    const v = window.localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return memory.has(key) ? JSON.parse(memory.get(key)) : fallback
  }
}
function write(key, val) {
  const s = JSON.stringify(val)
  try {
    window.localStorage.setItem(key, s)
  } catch {
    memory.set(key, s)
  }
}
function remove(key) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    memory.delete(key)
  }
}

function scramble(email, pw) {
  let h = 5381
  const s = `tradelab|${email}|${pw}`
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}
const normEmail = (e) => String(e || '').trim().toLowerCase()

export function registerUser({ name, email, password }) {
  name = String(name || '').trim()
  email = normEmail(email)
  if (name.length < 2) throw new Error('Please enter your name (at least 2 letters).')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address, like name@college.edu.')
  if (String(password || '').length < 6) throw new Error('Choose a demo password with at least 6 characters.')
  const users = read(K_USERS, {})
  if (users[email]) throw new Error('An account with this email already exists in this browser. Try logging in instead.')
  users[email] = { name, email, pass: scramble(email, password), created: Date.now() }
  write(K_USERS, users)
  write(dataKey(email), createUserData({ name, email }))
  return email
}
export function loginUser({ email, password }) {
  email = normEmail(email)
  const users = read(K_USERS, {})
  const u = users[email]
  if (!u) throw new Error('No demo account found for this email. Please register first.')
  if (u.pass !== scramble(email, password || '')) throw new Error('That password does not match. Please try again.')
  return email
}
export function ensureDemoUser() {
  const email = 'demo@tradelab.in'
  const users = read(K_USERS, {})
  if (!users[email]) {
    users[email] = { name: 'Demo Student', email, pass: scramble(email, 'demo123'), created: Date.now() }
    write(K_USERS, users)
    write(dataKey(email), createUserData({ name: 'Demo Student', email }))
  }
  return email
}
export const getSessionEmail = () => {
  const e = read(K_SESSION, null)
  return e && read(K_USERS, {})[e] ? e : null
}
export const setSession = (email) => write(K_SESSION, email)
export const clearSession = () => remove(K_SESSION)
export function loadUserData(email) {
  const u = read(K_USERS, {})[email]
  const d = read(dataKey(email), null)
  if (d && d.version === 1) return d
  return createUserData({ name: u?.name || 'Investor', email })
}
export const saveUserData = (email, data) => write(dataKey(email), data)
