import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const OPEN_HOUR = 11
const CLOSE_HOUR = 23
const APPOINTMENT_LENGTH = 60

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function timeToMinutes(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(value || '')
  if (!match) return -1
  return Number(match[1]) * 60 + Number(match[2])
}

function getSlots(appointments, date) {
  return Array.from({ length: CLOSE_HOUR - OPEN_HOUR }, (_, index) => {
    const startMinutes = (OPEN_HOUR + index) * 60
    const isTaken = appointments.some(appointment => appointment.date === date &&
      startMinutes < timeToMinutes(appointment.time) + (appointment.durationMinutes || APPOINTMENT_LENGTH) &&
      startMinutes + APPOINTMENT_LENGTH > timeToMinutes(appointment.time))
    return { time: `${String(OPEN_HOUR + index).padStart(2, '0')}:00`, available: !isTaken }
  })
}

function readAppointments(filePath) {
  if (!existsSync(filePath)) return []
  const data = JSON.parse(readFileSync(filePath, 'utf8'))
  if (!Array.isArray(data)) throw new Error('Appointment store is invalid')
  return data
}

function supabaseCredentials() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '')
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? { url, key } : null
}

function fromDatabase(row) {
  return {
    id: row.id, clientName: row.client_name, clientPhone: row.client_phone, service: row.service,
    date: row.appointment_date, time: row.appointment_time.slice(0, 5), durationMinutes: row.duration_minutes,
    completed: row.completed, createdAt: row.created_at, ...(row.completed_at ? { completedAt: row.completed_at } : {}),
  }
}

function toDatabase(appointment) {
  return {
    id: appointment.id, client_name: appointment.clientName, client_phone: appointment.clientPhone,
    service: appointment.service, appointment_date: appointment.date, appointment_time: appointment.time,
    duration_minutes: appointment.durationMinutes, completed: appointment.completed,
    created_at: appointment.createdAt, completed_at: appointment.completedAt || null,
  }
}

async function databaseRequest(path, options = {}) {
  const credentials = supabaseCredentials()
  if (!credentials) throw new Error('Supabase is not configured. Add SUPABASE_URL and SUPABASE_SECRET_KEY to the server environment.')
  return fetch(`${credentials.url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: credentials.key,
      authorization: `Bearer ${credentials.key}`,
      'content-type': 'application/json',
      ...(options.headers || {}),
    },
  })
}

async function readStoredAppointments(filePath) {
  if (supabaseCredentials()) {
    const response = await databaseRequest('appointments?select=*&order=appointment_date.asc,appointment_time.asc')
    if (!response.ok) throw new Error(`Supabase appointment read failed (${response.status}).`)
    return (await response.json()).map(fromDatabase)
  }
  if (process.env.VERCEL) throw new Error('Supabase must be configured before enabling appointment storage on Vercel.')
  return readAppointments(filePath)
}

async function createStoredAppointment(filePath, appointment) {
  if (supabaseCredentials()) {
    const response = await databaseRequest('appointments', {
      method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify(toDatabase(appointment)),
    })
    if (response.status === 409) return null
    if (!response.ok) throw new Error(`Supabase appointment insert failed (${response.status}).`)
    const rows = await response.json()
    return rows[0] ? fromDatabase(rows[0]) : appointment
  }
  if (process.env.VERCEL) throw new Error('Supabase must be configured before enabling appointment storage on Vercel.')
  const appointments = readAppointments(filePath)
  if (appointments.some(item => item.date === appointment.date && item.time === appointment.time)) return null
  writeFileSync(`${filePath}.tmp`, JSON.stringify([...appointments, appointment], null, 2), 'utf8')
  renameSync(`${filePath}.tmp`, filePath)
  return appointment
}

async function completeStoredAppointment(filePath, id) {
  if (supabaseCredentials()) {
    const response = await databaseRequest(`appointments?id=eq.${encodeURIComponent(id)}&completed=eq.false`, {
      method: 'PATCH', headers: { prefer: 'return=representation' },
      body: JSON.stringify({ completed: true, completed_at: new Date().toISOString() }),
    })
    if (!response.ok) throw new Error(`Supabase appointment update failed (${response.status}).`)
    const rows = await response.json()
    if (rows[0]) return { appointment: fromDatabase(rows[0]), changed: true }
    const existing = (await readStoredAppointments(filePath)).find(item => item.id === id)
    return { appointment: existing || null, changed: false }
  }
  if (process.env.VERCEL) throw new Error('Supabase must be configured before enabling appointment storage on Vercel.')
  const appointments = readAppointments(filePath)
  const index = appointments.findIndex(item => item.id === id)
  if (index < 0) return { appointment: null, changed: false }
  if (appointments[index].completed) return { appointment: appointments[index], changed: false }
  appointments[index] = { ...appointments[index], completed: true, completedAt: new Date().toISOString() }
  writeFileSync(`${filePath}.tmp`, JSON.stringify(appointments, null, 2), 'utf8')
  renameSync(`${filePath}.tmp`, filePath)
  return { appointment: appointments[index], changed: true }
}

function json(res, statusCode, body) {
  res.writeHead(statusCode, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body)
  if (typeof req.body === 'string') {
    try { return Promise.resolve(JSON.parse(req.body || '{}')) } catch { return Promise.reject(new Error('Request body must be JSON')) }
  }
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', chunk => {
      body += chunk
      if (body.length > 16_000) reject(new Error('Request is too large'))
    })
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')) } catch { reject(new Error('Request body must be JSON')) }
    })
    req.on('error', reject)
  })
}

async function sendWebhook(url, embeds) {
  if (!url) return false
  try {
    const response = await fetch(url, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'Mohammed Charchour · Appointments', embeds, allowed_mentions: { parse: [] } }),
    })
    if (!response.ok) console.error('Discord webhook failed:', response.status, await response.text())
    return response.ok
  } catch (error) {
    console.error('Discord webhook request failed:', error.message)
    return false
  }
}

function displayDate(date) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Casablanca', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(`${date}T12:00:00Z`))
}

function appointmentEmbed(appointment, completed = false) {
  const endHour = String(Number(appointment.time.slice(0, 2)) + 1).padStart(2, '0')
  return {
    title: completed ? 'Appointment completed' : 'New appointment booked',
    color: completed ? 0x536b58 : 0x57708a,
    description: completed ? 'The client visit has been marked complete.' : 'A new hour has been reserved.',
    fields: [
      { name: 'Client', value: appointment.clientName, inline: true },
      { name: 'Phone', value: appointment.clientPhone, inline: true },
      { name: 'Service', value: appointment.service, inline: true },
      { name: 'Date', value: displayDate(appointment.date), inline: true },
      { name: 'Time', value: `${appointment.time}–${endHour}:00`, inline: true },
      { name: 'Status', value: completed ? 'Complete' : 'Booked', inline: true },
    ],
    footer: { text: 'Chefchaouen local time · Mohammed Charchour' },
    timestamp: new Date().toISOString(),
  }
}

function calendarEmbed(appointments, weekStart) {
  const fields = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${weekStart}T12:00:00Z`)
    date.setUTCDate(date.getUTCDate() + index)
    const day = date.toISOString().slice(0, 10)
    const dayAppointments = appointments.filter(item => item.date === day).sort((a, b) => a.time.localeCompare(b.time))
    return {
      name: displayDate(day),
      value: dayAppointments.length
        ? dayAppointments.map(item => `${item.time} · ${item.clientName} · ${item.service}${item.completed ? ' · DONE' : ''}`).join('\n').slice(0, 800)
        : 'No appointments',
    }
  })
  return {
    title: `Weekly appointments · ${displayDate(weekStart)}`,
    color: 0x222222,
    fields,
    footer: { text: 'Times shown in Chefchaouen local time' },
    timestamp: new Date().toISOString(),
  }
}

async function notifyBooking(appointment, appointments, completed = false) {
  const week = new Date(`${appointment.date}T12:00:00Z`)
  const weekday = (week.getUTCDay() + 6) % 7
  week.setUTCDate(week.getUTCDate() - weekday)
  const weekStart = week.toISOString().slice(0, 10)
  const eventsHook = process.env.DISCORD_EVENTS_WEBHOOK
  const calendarHook = process.env.DISCORD_CALENDAR_WEBHOOK
  const eventSent = await sendWebhook(eventsHook, [appointmentEmbed(appointment, completed)])
  const calendarSent = await sendWebhook(calendarHook, [calendarEmbed(appointments, weekStart)])
  return { eventSent, calendarSent }
}

export function createApiHandler() {
  const dataDirectory = join(process.cwd(), 'data')
  const filePath = join(dataDirectory, 'appointments.json')
  if (!process.env.VERCEL) mkdirSync(dataDirectory, { recursive: true })

  return async function appointmentApi(req, res, next = () => {}) {
    const requestUrl = new URL(req.url || '/', 'http://localhost')
    if (!requestUrl.pathname.startsWith('/api/')) return next()
    try {
      if (req.method === 'GET' && requestUrl.pathname === '/api/availability') {
        const date = requestUrl.searchParams.get('date')
        if (!validDate(date)) return json(res, 400, { error: 'Choose a valid date.' })
        return json(res, 200, { date, timeZone: 'Africa/Casablanca', slots: getSlots(await readStoredAppointments(filePath), date) })
      }

      if (requestUrl.pathname.startsWith('/api/admin/')) {
        const adminPin = process.env.ADMIN_PIN
        if (!adminPin) return json(res, 503, { error: 'The barber dashboard PIN is not configured on the server.' })
        if (req.headers['x-admin-pin'] !== adminPin) return json(res, 401, { error: 'Enter the correct dashboard PIN.' })
      }

      if (req.method === 'GET' && requestUrl.pathname === '/api/admin/appointments') {
        const weekStart = requestUrl.searchParams.get('week')
        if (!validDate(weekStart)) return json(res, 400, { error: 'Choose a valid week.' })
        const weekEndDate = new Date(`${weekStart}T12:00:00Z`)
        weekEndDate.setUTCDate(weekEndDate.getUTCDate() + 7)
        const weekEnd = weekEndDate.toISOString().slice(0, 10)
        return json(res, 200, { appointments: (await readStoredAppointments(filePath)).filter(item => item.date >= weekStart && item.date < weekEnd) })
      }

      if (req.method === 'POST' && requestUrl.pathname === '/api/admin/complete') {
        const id = requestUrl.searchParams.get('id')
        if (!id) return json(res, 400, { error: 'Appointment ID is required.' })
        const result = await completeStoredAppointment(filePath, id)
        if (!result.appointment) return json(res, 404, { error: 'Appointment not found.' })
        if (!result.changed) return json(res, 200, { appointment: result.appointment, notification: null })
        const appointments = await readStoredAppointments(filePath)
        const notification = await notifyBooking(result.appointment, appointments, true)
        return json(res, 200, { appointment: result.appointment, notification })
      }

      if (req.method === 'POST' && requestUrl.pathname === '/api/appointments') {
        const body = await readBody(req)
        const clientName = String(body.clientName || '').trim()
        const clientPhone = String(body.clientPhone || '').trim()
        const service = String(body.service || '').trim()
        const date = String(body.date || '')
        const time = String(body.time || '')
        const startMinutes = timeToMinutes(time)
        if (clientName.length < 2 || clientName.length > 80) return json(res, 400, { error: 'Enter a client name between 2 and 80 characters.' })
        if (!/^[+\d\s().-]{7,24}$/.test(clientPhone)) return json(res, 400, { error: 'Enter a valid client phone number.' })
        if (!['The classic cut', 'Skin and ritual', 'Beard trim'].includes(service)) return json(res, 400, { error: 'Choose a service.' })
        if (!validDate(date)) return json(res, 400, { error: 'Choose a valid date.' })
        if (startMinutes < OPEN_HOUR * 60 || startMinutes + APPOINTMENT_LENGTH > CLOSE_HOUR * 60 || startMinutes % 60 !== 0) {
          return json(res, 400, { error: 'Choose an available hourly appointment time.' })
        }

        const appointment = {
          id: crypto.randomUUID(), clientName, clientPhone, service, date, time,
          durationMinutes: APPOINTMENT_LENGTH, completed: false, createdAt: new Date().toISOString(),
        }
        const savedAppointment = await createStoredAppointment(filePath, appointment)
        if (!savedAppointment) return json(res, 409, { error: 'That hour was just booked. Choose another available time.' })
        const updatedAppointments = await readStoredAppointments(filePath)

        let notification = { eventSent: false, calendarSent: false }
        try { notification = await notifyBooking(savedAppointment, updatedAppointments) } catch (error) {
          console.error('Discord notification failed:', error.message)
        }
        return json(res, 201, { appointment: savedAppointment, notification })
      }

      return json(res, 404, { error: 'API route not found.' })
    } catch (error) {
      if (error.message === 'Request body must be JSON' || error.message === 'Request is too large') {
        return json(res, 400, { error: error.message })
      }
      console.error('Appointment API error:', error)
      return json(res, 500, { error: 'The appointment service is unavailable right now.' })
    }
  }
}
