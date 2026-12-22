import { useEffect, useState } from 'react'

const SHOP_NUMBER = '212687357519'
const services = ['The classic cut', 'Skin and ritual', 'Beard trim']

function todayInChefchaouen() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

export default function AppointmentForm() {
  const [date, setDate] = useState(todayInChefchaouen)
  const [slots, setSlots] = useState([])
  const [form, setForm] = useState({ clientName: '', clientPhone: '', service: services[0], time: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [whatsAppUrl, setWhatsAppUrl] = useState('')
  const [whatsAppSent, setWhatsAppSent] = useState(false)

  useEffect(() => {
    let active = true
    setSlots([])
    setForm(current => ({ ...current, time: '' }))
    fetch(`/api/availability?date=${encodeURIComponent(date)}`, { cache: 'no-store' })
      .then(response => response.json().then(data => ({ response, data })))
      .then(({ response, data }) => {
        if (!response.ok) throw new Error(data.error || 'Could not load appointment times.')
        if (active) setSlots(data.slots)
      })
      .catch(reason => { if (active) setError(reason.message) })
    return () => { active = false }
  }, [date])

  const update = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    const whatsAppWindow = window.open('about:blank', '_blank')
    setBusy(true)
    setError('')
    setWhatsAppUrl('')
    setWhatsAppSent(false)
    try {
      const response = await fetch('/api/appointments', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...form, date }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not save this appointment.')
      const message = [
        'New appointment request · Mohammed Charchour',
        `Client: ${form.clientName}`,
        `Phone: ${form.clientPhone}`,
        `Service: ${form.service}`,
        `Date: ${date}`,
        `Time: ${form.time}–${String(Number(form.time.slice(0, 2)) + 1).padStart(2, '0')}:00 (Chefchaouen)`,
      ].join('\n')
      setWhatsAppSent(Boolean(data.whatsappSent))
      if (!data.whatsappSent) {
        const messageUrl = `https://wa.me/${SHOP_NUMBER}?text=${encodeURIComponent(message)}`
        setWhatsAppUrl(messageUrl)
        if (whatsAppWindow) whatsAppWindow.location.href = messageUrl
      } else if (whatsAppWindow) {
        whatsAppWindow.close()
      }
      setSlots(current => current.map(slot => slot.time === form.time ? { ...slot, available: false } : slot))
      setForm(current => ({ ...current, time: '' }))
    } catch (reason) {
      if (whatsAppWindow && !whatsAppWindow.closed) whatsAppWindow.close()
      setError(reason.message)
      if (reason.message.includes('just booked')) {
        const response = await fetch(`/api/availability?date=${encodeURIComponent(date)}`, { cache: 'no-store' })
        if (response.ok) setSlots((await response.json()).slots)
      }
    } finally { setBusy(false) }
  }

  return <section id="appointments" className="booking-section bg-[#f0f0ed] text-[#111]">
    <div className="mx-auto grid max-w-[1500px] gap-12 px-5 py-24 md:grid-cols-12 md:gap-8 md:px-8 md:py-32">
      <div className="md:col-span-5"><p className="section-label text-black/45">Make some time</p><h2 className="mt-7 text-5xl font-normal leading-[1.02] tracking-[-.05em] md:text-7xl">Book your<br/>chair.</h2><p className="mt-6 max-w-sm text-sm leading-6 text-black/65">Choose a service and an open hour. Each appointment lasts 60 minutes, and booked times are held for everyone.</p><p className="mt-8 text-[9px] uppercase tracking-[.12em] text-black/45">Every day · 11:00–23:00 · Chefchaouen time</p></div>
      <div className="md:col-span-6 md:col-start-7">
        <form className="booking-form" onSubmit={submit}>
          <label className="booking-field">Your name<input name="clientName" autoComplete="name" value={form.clientName} onChange={update} minLength="2" maxLength="80" required /></label>
          <label className="booking-field">Your phone number<input name="clientPhone" type="tel" autoComplete="tel" value={form.clientPhone} onChange={update} placeholder="+212 …" required /></label>
          <label className="booking-field">Service<select name="service" value={form.service} onChange={update}>{services.map(service => <option key={service}>{service}</option>)}</select></label>
          <label className="booking-field">Date<input type="date" min={todayInChefchaouen()} value={date} onChange={event => setDate(event.target.value)} required /></label>
          <label className="booking-field">Available time<select name="time" value={form.time} onChange={update} required><option value="">Select an open hour</option>{slots.map(slot => <option key={slot.time} value={slot.time} disabled={!slot.available}>{slot.time}{slot.available ? '' : ' · booked'}</option>)}</select></label>
          <button className="booking-submit" type="submit" disabled={busy || !form.time}>{busy ? 'Saving appointment…' : 'Reserve this hour'} <span>↗</span></button>
          {error && <p className="booking-feedback" role="alert">{error}</p>}
        </form>
        {whatsAppSent && <div className="booking-success" role="status"><p>Your hour is reserved and the appointment notification was submitted to WhatsApp.</p></div>}
        {whatsAppUrl && <div className="booking-success" role="status"><p>Your hour is reserved. WhatsApp opened with the details. Tap Send to notify the shop.</p><a className="booking-whatsapp" href={whatsAppUrl} target="_blank" rel="noreferrer">Open WhatsApp message <span>↗</span></a></div>}
      </div>
    </div>
  </section>
}
