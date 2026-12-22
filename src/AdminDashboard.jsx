import { useCallback, useEffect, useMemo, useState } from 'react'

function todayInChefchaouen() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return `${value.year}-${value.month}-${value.day}`
}

function mondayOf(dateString) {
  const date = new Date(`${dateString}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7)
  return date.toISOString().slice(0, 10)
}

function moveWeek(dateString, amount) {
  const date = new Date(`${dateString}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount * 7)
  return date.toISOString().slice(0, 10)
}

function addDays(dateString, amount) {
  const date = new Date(`${dateString}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

function showDay(dateString) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Casablanca', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${dateString}T12:00:00Z`))
}

async function readApiResponse(response) {
  const text = await response.text()
  try { return JSON.parse(text) } catch {
    throw new Error(`The Vercel API returned a non-JSON response (${response.status}). Redeploy the latest code and confirm the project root is website.`)
  }
}

export default function AdminDashboard() {
  const [pin, setPin] = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [week, setWeek] = useState(() => mondayOf(todayInChefchaouen()))
  const [appointments, setAppointments] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [workingId, setWorkingId] = useState('')
  const [toast, setToast] = useState('')

  const loadAppointments = useCallback(async () => {
    if (!authenticated) return
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/admin/appointments?week=${week}`, { headers: { 'x-admin-pin': pin }, cache: 'no-store' })
      const data = await readApiResponse(response)
      if (!response.ok) throw new Error(data.error || 'Could not load appointments.')
      setAppointments(data.appointments)
    } catch (reason) { setError(reason.message) } finally { setLoading(false) }
  }, [authenticated, pin, week])

  useEffect(() => { loadAppointments() }, [loadAppointments])

  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const key = addDays(week, index)
    return { date: key, appointments: appointments.filter(item => item.date === key).sort((a, b) => a.time.localeCompare(b.time)) }
  }), [appointments, week])

  async function completeAppointment(appointment) {
    setWorkingId(appointment.id)
    setError('')
    setToast('')
    try {
      const response = await fetch(`/api/admin/complete?id=${encodeURIComponent(appointment.id)}`, {
        method: 'POST', headers: { 'x-admin-pin': pin },
      })
      const data = await readApiResponse(response)
      if (!response.ok) throw new Error(data.error || 'Could not finish this appointment.')
      setAppointments(current => current.map(item => item.id === appointment.id ? data.appointment : item))
      setToast(data.notification?.eventSent && data.notification?.calendarSent
        ? 'Marked complete. Both Discord channels were updated.'
        : 'Marked complete. Check the Discord webhook settings if the notifications are missing.')
    } catch (reason) { setError(reason.message) } finally { setWorkingId('') }
  }

  function login(event) {
    event.preventDefault()
    setAuthenticated(true)
  }

  return <main className="admin-page min-h-screen bg-[#efefed] text-[#111]">
    <header className="admin-header"><a className="admin-brand" href="/">MOHAMMED CHARCHOUR</a><span>BARBER DESK · CHEFCHAOUEN</span></header>
    {!authenticated ? <section className="admin-login"><p className="admin-eyebrow">PRIVATE DASHBOARD</p><h1>Good to see you.</h1><p>Enter your barber PIN to open the weekly appointment book.</p><form onSubmit={login}><label className="booking-field">Dashboard PIN<input type="password" value={pin} onChange={event => setPin(event.target.value)} autoComplete="current-password" required/></label><button className="booking-submit" type="submit">Open the appointment book <span>↗</span></button></form></section> : <section className="admin-content">
      <div className="admin-title-row"><div><p className="admin-eyebrow">YOUR WEEK AT A GLANCE</p><h1>Appointment book</h1><p className="admin-subtitle">Mark each visit complete when the client leaves. Your two Discord channels refresh after bookings and completions.</p></div><button className="admin-refresh" onClick={loadAppointments}>Refresh ↻</button></div>
      <div className="admin-week-nav"><button onClick={() => setWeek(current => moveWeek(current, -1))}>← Previous week</button><strong>{showDay(week)} – {showDay(addDays(week, 6))}</strong><button onClick={() => setWeek(current => moveWeek(current, 1))}>Next week →</button></div>
      {toast && <p className="admin-toast" role="status">{toast}</p>}{error && <p className="admin-error" role="alert">{error}</p>}
      {loading ? <p className="admin-empty">Loading appointments…</p> : <div className="admin-calendar">{days.map(day => <section className="admin-day" key={day.date}><header><h2>{showDay(day.date)}</h2><span>{day.appointments.length} {day.appointments.length === 1 ? 'visit' : 'visits'}</span></header>{day.appointments.length === 0 ? <p className="admin-empty">Nothing booked</p> : day.appointments.map(appointment => <article className={`admin-appointment ${appointment.completed ? 'is-completed' : ''}`} key={appointment.id}><div className="admin-time">{appointment.time}<small>60 MIN</small></div><div className="admin-client"><h3>{appointment.clientName}</h3><a href={`tel:${appointment.clientPhone}`}>{appointment.clientPhone}</a><p>{appointment.service}</p></div><span className={`admin-status ${appointment.completed ? 'complete' : ''}`}>{appointment.completed ? 'COMPLETE' : 'BOOKED'}</span>{!appointment.completed && <button className="admin-complete" disabled={workingId === appointment.id} onClick={() => completeAppointment(appointment)}>{workingId === appointment.id ? 'Saving…' : 'Mark finished'}</button>}</article>)}</section>)}</div>}
    </section>}
  </main>
}
