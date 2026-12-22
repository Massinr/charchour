import { useEffect, useState } from 'react'
import ParticleTitle from './ParticleTitle.jsx'
import AppointmentForm from './AppointmentForm.jsx'
import barberPhotos from '../assets/photos.js'

const services = [
  ['01', 'The classic cut', 'A considered shape, carefully finished.'],
  ['02', 'Skin and ritual', 'A restorative reset, from towel to finish.'],
  ['03', 'Beard trim', 'Clean lines and an easy shape.'],
]

function BarberPole() {
  return <div className="pole-stage" role="img" aria-label="Three dimensional barber pole"><div className="pole-shadow"/><div className="pole-mount"/><div className="pole-cap pole-cap-top"/><div className="pole-cylinder"><div className="pole-stripes"/></div><div className="pole-cap pole-cap-bottom"/><div className="pole-base"/></div>
}

function Reveal({ children, className = '' }) {
  return <div className={`reveal ${className}`}>{children}</div>
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible')
        observer.unobserve(entry.target)
      }
    }), { threshold: 0.12 })
    document.querySelectorAll('.reveal').forEach(node => observer.observe(node))
    return () => { window.removeEventListener('scroll', onScroll); observer.disconnect() }
  }, [])

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText('12 Rue Hassan II, Chefchaouen, Morocco')
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch { setCopied(false) }
  }
  const closeMenu = () => setMenuOpen(false)

  return <div className="min-h-screen bg-[#090909] text-[#efefed]">
    <header className={`site-header fixed inset-x-0 top-0 z-30 flex h-[68px] items-center justify-between px-5 md:px-8 ${scrolled ? 'site-header-scrolled' : ''}`}>
      <a className="brand flex items-center gap-3" href="#home" aria-label="Mohammed Charchour home"><span className="brand-mark">MC</span><span>Mohammed Charchour</span></a>
      <button className="menu-button flex flex-col gap-[6px] p-2 md:hidden" aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(value => !value)}><span/><span/></button>
      <nav className={`site-nav ${menuOpen ? 'site-nav-open' : ''}`}>
        <a href="#services" onClick={closeMenu}>Services <sup>01</sup></a><a href="#appointments" onClick={closeMenu}>Appointments <sup>02</sup></a><a href="#academy" onClick={closeMenu}>Academy <sup>03</sup></a><a href="#story" onClick={closeMenu}>Our approach <sup>04</sup></a><a href="#visit" onClick={closeMenu}>Find us <sup>05</sup></a>
      </nav>
      <a className="header-note hidden lg:block" href="#appointments">Book an appointment <span>↗</span></a>
    </header>

    <main>
      <section id="home" className="hero relative min-h-[680px] overflow-hidden md:min-h-[790px]">
        <div className="hero-montage" aria-hidden="true"><div className="hero-panel hero-panel-one" style={{backgroundImage:`url(${barberPhotos.heroLeft})`}}/><div className="hero-panel hero-panel-two" style={{backgroundImage:`url(${barberPhotos.heroCenter})`}}/><div className="hero-panel hero-panel-three" style={{backgroundImage:`url(${barberPhotos.heroRight})`}}/></div>
        <div className="hero-wash"/>
        <div className="hero-copy absolute inset-x-0 bottom-0 z-10 mx-auto grid max-w-[1500px] items-end gap-7 px-5 pb-20 pt-36 md:grid-cols-[1fr_1.1fr_.7fr] md:px-8 md:pb-12">
          <Reveal className="hero-kicker"><span className="tiny-index">Barbering · Chefchaouen</span><p className="mt-3 max-w-[220px] text-xs leading-5 text-white/75">A good cut changes the way the day feels.</p></Reveal>
          <Reveal className="hero-brand"><ParticleTitle text="MOHAMMED CHARCHOUR"/><span className="hero-caption">Cut with care. Worn your way.</span></Reveal>
          <Reveal className="hero-side-note"><span>Craft and community</span><p>Classic barbering<br/>for every day.</p><a href="#services">Explore the shop <b>↘</b></a></Reveal>
        </div>
        <div className="hero-footer absolute bottom-0 left-0 right-0 z-10 flex justify-between px-5 py-3 text-[9px] uppercase tracking-[.13em] text-white/55 md:px-8"><span>01 / The chair</span><a href="#services">Scroll to explore ↓</a><span className="hidden md:block">Est. every day</span></div>
      </section>

      <section id="services" className="services-section bg-[#f0f0ed] text-[#111]">
        <div className="mx-auto max-w-[1500px] px-5 pb-24 pt-20 md:px-8 md:pb-32 md:pt-28">
          <div className="service-intro grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-end">
            <Reveal><p className="section-label text-black/45">01 / In the chair</p><h2 className="mt-7 max-w-lg text-4xl font-normal leading-[1.04] tracking-[-.045em] md:text-6xl">Good grooming,<br/>without the fuss.</h2></Reveal>
            <Reveal className="md:justify-self-end"><p className="max-w-md text-base leading-7 text-black/70 md:text-lg">Familiar rituals, shaped around you. Come in for a clean-up or take a little time for yourself.</p><a className="ink-link mt-5 inline-flex items-center gap-5" href="#contact">Ask us what suits you <span>↗</span></a></Reveal>
          </div>
          <div className="service-gallery mt-12 grid gap-[2px] md:mt-16 md:grid-cols-12">
            <article className="service-image service-image-cut relative md:col-span-5"><img src={barberPhotos.haircut} alt="Barber carefully cutting a client's hair"/><div className="service-image-label"><span>01</span><span>THE CLASSIC CUT</span></div></article>
            <article className="service-image service-image-beard relative md:col-span-4"><img src={barberPhotos.tools} alt="Barber scissors and grooming tools"/><div className="service-image-label"><span>02</span><span>BEARD AND DETAIL</span></div></article>
            <div className="service-index flex flex-col justify-between bg-[#e3e3e0] p-5 md:col-span-3 md:p-7">
              <p className="section-label text-black/45">In good hands</p>
              <div>{services.map(([number, name, detail]) => <article className="service-row" key={number}><span>{number}</span><div><h3>{name}</h3><p>{detail}</p></div><b>↗</b></article>)}</div>
              <span className="text-[9px] uppercase tracking-[.13em] text-black/45">Three ways to reset</span>
            </div>
          </div>
        </div>
      </section>

      <AppointmentForm />

      <section className="feature-section relative min-h-[660px] overflow-hidden md:min-h-[790px]">
        <div className="feature-photo absolute inset-0" style={{backgroundImage:`url(${barberPhotos.shop})`}}/>
        <div className="feature-shade absolute inset-0"/>
        <div className="relative mx-auto flex min-h-[660px] max-w-[1500px] flex-col justify-between px-5 py-8 md:min-h-[790px] md:px-8 md:py-10">
          <div className="flex items-start justify-between"><p className="section-label text-white/65">02 / The everyday</p><p className="max-w-[180px] text-right text-xs leading-5 text-white/65">A little room<br/>to slow down.</p></div>
          <div className="grid items-end gap-8 md:grid-cols-[1fr_1fr]">
            <Reveal><p className="text-xs uppercase tracking-[.14em] text-white/70">A seat, a conversation, a fresh start.</p><h2 className="mt-5 max-w-2xl text-5xl font-normal leading-[.98] tracking-[-.055em] md:text-7xl">Leave a little<br/>lighter.</h2></Reveal>
            <Reveal className="md:justify-self-end"><div className="feature-note"><span>THE BARBER POLE</span><BarberPole/><p>Good work takes time.<br/>We’ll make it worth yours.</p></div></Reveal>
          </div>
          <div className="flex justify-between border-t border-white/35 pt-3 text-[9px] uppercase tracking-[.13em] text-white/60"><span>At your own pace</span><span>Mohammed Charchour · Chefchaouen</span></div>
        </div>
      </section>

      <section id="academy" className="academy-section bg-[#e5e5e2] text-[#111]">
        <div className="mx-auto grid max-w-[1500px] gap-10 px-5 py-24 md:grid-cols-12 md:gap-8 md:px-8 md:py-32">
          <div className="academy-image relative md:col-span-6"><img src={barberPhotos.tools} alt="Barber tools ready for a cut"/><span className="image-credit">Tools of the trade · 01</span></div>
          <div className="academy-copy flex flex-col justify-between md:col-span-5 md:col-start-8">
            <Reveal><p className="section-label text-black/45">03 / Learn the craft</p><h2 className="mt-8 text-5xl font-normal leading-[1.02] tracking-[-.05em] md:text-7xl">Pass it<br/>forward.</h2><p className="mt-7 max-w-md text-base leading-7 text-black/70">Good skills are built through practice and shared with care. Our hands-on sessions cover clipper control, clean fades, and the details that make a cut feel complete.</p><a className="ink-link mt-6 inline-flex items-center gap-5" href="#contact">Ask about the academy <span>↗</span></a></Reveal>
            <div className="academy-facts mt-12">{[['01','Small groups'],['02','Hands-on practice'],['03','Built on the basics']].map(([n,label])=><div key={n}><span>{n}</span><p>{label}</p></div>)}</div>
          </div>
        </div>
      </section>

      <section id="story" className="story-section bg-[#f0f0ed] text-[#111]">
        <div className="mx-auto max-w-[1500px] px-5 py-24 md:px-8 md:py-32">
          <div className="story-heading grid gap-7 md:grid-cols-[1fr_1fr] md:items-end"><Reveal><p className="section-label text-black/45">04 / Our approach</p><h2 className="mt-7 max-w-xl text-4xl font-normal leading-[1.06] tracking-[-.045em] md:text-6xl">A good barber<br/>knows when to listen.</h2></Reveal><Reveal className="md:justify-self-end"><p className="max-w-sm text-sm leading-6 text-black/65">We believe the best work starts with a conversation and ends with you feeling like yourself. No rush, no fuss, just care in the details.</p></Reveal></div>
          <div className="story-collage mt-12 md:mt-16"><img className="story-large" src={barberPhotos.haircut} alt="A barber at work in the shop"/><img className="story-small" src={barberPhotos.shop} alt="The barber shop interior"/><div className="story-values">{[['01','Personal attention','We start by hearing what you want.'],['02','Practice and patience','The details get the time they need.'],['03','Good company','A shop should feel easy to come back to.']].map(([n,title,body])=><article key={n}><span>{n}</span><div><h3>{title}</h3><p>{body}</p></div></article>)}</div></div>
        </div>
      </section>

      <section id="visit" className="visit-section bg-[#111] text-[#efefed]">
        <div className="mx-auto grid max-w-[1500px] gap-12 px-5 py-20 md:grid-cols-12 md:items-end md:px-8 md:py-28">
          <Reveal className="md:col-span-7"><p className="section-label text-white/45">05 / Come by</p><h2 className="mt-7 text-5xl font-normal leading-[1.02] tracking-[-.05em] md:text-7xl">Your chair<br/>is waiting.</h2></Reveal>
          <div className="visit-info md:col-span-4 md:col-start-9"><p className="section-label text-white/45">Sample address</p><address>12 Rue Hassan II<br/>Chefchaouen, Morocco</address><button className="copy-address" onClick={copyAddress}>{copied ? 'Address copied ✓' : 'Copy address ↗'}</button><div className="hours-row"><span>EVERY DAY</span><span>11:00 TO 23:00</span></div><div className="hours-row"><span>QUESTIONS</span><a href="tel:+212604388456">06 04 38 84 56 ↗</a></div></div>
          <div className="visit-map md:col-span-4 md:col-start-9"><iframe title="Map to sample address in Chefchaouen" src="https://maps.google.com/maps?q=12%20Rue%20Hassan%20II%2C%20Chefchaouen%2C%20Morocco&z=15&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade"/><p>MOHAMMED CHARCHOUR · CHEFCHAOUEN</p></div>
        </div>
      </section>
    </main>

    <footer id="contact" className="site-footer bg-[#090909] text-white">
      <div className="mx-auto grid max-w-[1500px] gap-10 px-5 py-16 md:grid-cols-12 md:px-8 md:py-20">
        <div className="md:col-span-5"><p className="section-label text-white/40">Mohammed Charchour · Chefchaouen</p><a className="footer-title mt-6 block text-5xl font-normal tracking-[-.06em] md:text-7xl" href="#home">See you<br/>in the chair.</a></div>
        <div className="footer-links md:col-span-3 md:col-start-8"><a href="#services">Services ↗</a><a href="#appointments">Appointments ↗</a><a href="#academy">Academy ↗</a><a href="#visit">Find us ↗</a><a href="mailto:charchourmh@gmail.com">charchourmh@gmail.com ↗</a><a className="admin-link" href="/admin">Barber dashboard ↗</a></div>
        <div className="footer-bottom flex flex-wrap justify-between gap-4 border-t border-white/20 pt-4 text-[9px] uppercase tracking-[.12em] text-white/45 md:col-span-12"><span>© 2026 Mohammed Charchour</span><a href="tel:+212604388456">+212 604 388 456</a><a href="#home">Back to top ↑</a></div>
      </div>
    </footer>
  </div>
}
