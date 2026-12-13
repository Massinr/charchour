import { useEffect, useRef } from 'react'

export default function ParticleTitle({ text }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    const mask = document.createElement('canvas')
    const maskContext = mask.getContext('2d', { willReadFrequently: true })
    const pointer = { x: -1000, y: -1000, active: false }
    let particles = []
    let frame = 0
    let width = 0
    let height = 0
    let pixelRatio = 1
    let disposed = false

    const resize = () => {
      const bounds = canvas.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      mask.width = Math.round(width)
      mask.height = Math.round(height)
      maskContext.clearRect(0, 0, width, height)
      const lines = width < 620 ? text.split(' ') : [text]
      const longestLine = Math.max(...lines.map(line => line.length))
      const fontSize = width < 620
        ? Math.min(68, width / (longestLine * 0.64))
        : Math.min(144, width / (text.length * 0.62))
      maskContext.font = `700 ${fontSize}px Manrope, Arial, sans-serif`
      maskContext.textAlign = 'center'
      maskContext.textBaseline = 'middle'
      maskContext.fillStyle = '#fff'
      const lineHeight = fontSize * 1.08
      lines.forEach((line, index) => {
        const y = height / 2 + (index - (lines.length - 1) / 2) * lineHeight
        maskContext.fillText(line, width / 2, y, width * 0.97)
      })

      const image = maskContext.getImageData(0, 0, mask.width, mask.height)
      const points = []
      const step = width < 620 ? 3 : 5
      for (let y = 0; y < mask.height; y += step) {
        for (let x = 0; x < mask.width; x += step) {
          if (image.data[(y * mask.width + x) * 4 + 3] > 120) points.push({ x, y })
        }
      }
      particles = points.map(point => ({
        x: Math.random() * width, y: Math.random() * height,
        targetX: point.x, targetY: point.y, vx: 0, vy: 0,
        size: 0.8 + Math.random() * 1.2, alpha: 0.55 + Math.random() * 0.45,
      }))
    }

    const draw = () => {
      if (disposed) return
      context.clearRect(0, 0, width, height)
      for (const particle of particles) {
        let forceX = 0
        let forceY = 0
        if (pointer.active) {
          const dx = particle.x - pointer.x
          const dy = particle.y - pointer.y
          const distance = Math.hypot(dx, dy)
          if (distance < 120 && distance > 0) {
            const force = ((120 - distance) / 120) * 8
            forceX = (dx / distance) * force
            forceY = (dy / distance) * force
          }
        }
        particle.vx += (particle.targetX - particle.x) * 0.018 + forceX
        particle.vy += (particle.targetY - particle.y) * 0.018 + forceY
        particle.vx *= 0.84
        particle.vy *= 0.84
        particle.x += particle.vx
        particle.y += particle.vy
        context.globalAlpha = Math.min(1, particle.alpha + Math.hypot(particle.vx, particle.vy) * 0.025)
        context.fillStyle = '#f0f0ed'
        context.beginPath()
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
        context.fill()
      }
      context.globalAlpha = 1
      frame = requestAnimationFrame(draw)
    }

    const movePointer = event => {
      const bounds = canvas.getBoundingClientRect()
      pointer.x = event.clientX - bounds.left
      pointer.y = event.clientY - bounds.top
      pointer.active = true
    }
    const clearPointer = () => { pointer.active = false }
    resize()
    frame = requestAnimationFrame(draw)
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    canvas.addEventListener('pointermove', movePointer)
    canvas.addEventListener('pointerleave', clearPointer)
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('pointermove', movePointer)
      canvas.removeEventListener('pointerleave', clearPointer)
    }
  }, [text])

  return <canvas ref={canvasRef} className="particle-title" aria-label={text} role="img" />
}
