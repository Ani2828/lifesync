import { FONT_FAMILY_CSS, type VisionBoard, type VisionElement } from './visionTypes'

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n')
  const lines: string[] = []
  for (const para of paragraphs) {
    if (!para) {
      lines.push('')
      continue
    }
    const words = para.split(/\s+/)
    let line = ''
    for (const word of words) {
      const next = line ? `${line} ${word}` : word
      if (ctx.measureText(next).width <= maxWidth) {
        line = next
      } else {
        if (line) lines.push(line)
        line = word
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const img = new Image()
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous'
    }
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function parseLinearGradient(ctx: CanvasRenderingContext2D, css: string, width: number, height: number): CanvasGradient | null {
  const stops = css.match(/#[0-9a-fA-F]{3,8}/g)
  if (!stops || stops.length < 2) return null
  const grad = ctx.createLinearGradient(0, 0, width, height)
  stops.forEach((hex, idx) => {
    grad.addColorStop(idx / (stops.length - 1), hex)
  })
  return grad
}

function drawPattern(ctx: CanvasRenderingContext2D, board: VisionBoard) {
  const { pattern, patternColor } = board.background
  if (pattern === 'none') return
  ctx.save()
  ctx.fillStyle = patternColor || 'rgba(40,30,22,0.12)'
  ctx.strokeStyle = patternColor || 'rgba(40,30,22,0.12)'
  ctx.lineWidth = 1

  if (pattern === 'dots') {
    for (let y = 12; y < board.height; y += 24) {
      for (let x = 12; x < board.width; x += 24) {
        ctx.beginPath()
        ctx.arc(x, y, 1.4, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  } else if (pattern === 'grid') {
    for (let x = 0; x <= board.width; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, board.height); ctx.stroke()
    }
    for (let y = 0; y <= board.height; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(board.width, y); ctx.stroke()
    }
  } else if (pattern === 'lined') {
    for (let y = 34; y <= board.height; y += 34) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(board.width, y); ctx.stroke()
    }
  } else if (pattern === 'checkers') {
    const size = 22
    for (let y = 0; y < board.height; y += size) {
      for (let x = 0; x < board.width; x += size) {
        if ((Math.floor(x / size) + Math.floor(y / size)) % 2 === 0) {
          ctx.fillRect(x, y, size, size)
        }
      }
    }
  } else if (pattern === 'diagonal') {
    ctx.lineWidth = 2
    for (let x = -board.height; x < board.width + board.height; x += 20) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + board.height, board.height); ctx.stroke()
    }
  }
  ctx.restore()
}

function drawCoverImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const imgRatio = img.width / Math.max(1, img.height)
  const boxRatio = w / Math.max(1, h)
  let sx = 0, sy = 0, sw = img.width, sh = img.height
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio
    sx = (img.width - sw) / 2
  } else {
    sh = img.width / boxRatio
    sy = (img.height - sh) / 2
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

async function drawElement(
  ctx: CanvasRenderingContext2D,
  el: VisionElement,
  canvasRoot: HTMLElement | null,
): Promise<boolean> {
  let skippedExternal = false
  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity ?? 1))
  const cx = el.x + el.width / 2
  const cy = el.y + el.height / 2
  ctx.translate(cx, cy)
  ctx.rotate(((el.rotation || 0) * Math.PI) / 180)
  if (el.flipX) ctx.scale(-1, 1)

  const x = -el.width / 2
  const y = -el.height / 2

  if (el.shadow && el.kind !== 'sticker') {
    ctx.shadowColor = 'rgba(20, 14, 10, 0.16)'
    ctx.shadowBlur = 18
    ctx.shadowOffsetY = 8
  }

  if (el.kind === 'shape') {
    ctx.fillStyle = el.bgColor || '#e8c7c8'
    const kind = el.shapeKind || 'rect'
    if (kind === 'circle') {
      ctx.beginPath()
      ctx.ellipse(0, 0, el.width / 2, el.height / 2, 0, 0, Math.PI * 2)
      ctx.fill()
      if (el.borderWidth && el.borderColor) {
        ctx.strokeStyle = el.borderColor; ctx.lineWidth = el.borderWidth; ctx.stroke()
      }
    } else if (kind === 'pill') {
      roundRectPath(ctx, x, y, el.width, el.height, Math.min(el.width, el.height) / 2)
      ctx.fill()
    } else if (kind === 'diamond') {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(x + el.width, 0)
      ctx.lineTo(0, y + el.height)
      ctx.lineTo(x, 0)
      ctx.closePath()
      ctx.fill()
    } else if (kind === 'arch') {
      const r = el.width / 2
      ctx.beginPath()
      ctx.moveTo(x, y + el.height)
      ctx.lineTo(x, y + r)
      ctx.arc(0, y + r, r, Math.PI, 0, false)
      ctx.lineTo(x + el.width, y + el.height)
      ctx.closePath()
      ctx.fill()
    } else {
      roundRectPath(ctx, x, y, el.width, el.height, el.radius ?? 14)
      ctx.fill()
      if (el.borderWidth && el.borderColor) {
        ctx.shadowColor = 'transparent'
        ctx.strokeStyle = el.borderColor; ctx.lineWidth = el.borderWidth; ctx.stroke()
      }
    }
  } else if (el.kind === 'card' || el.kind === 'note') {
    const pad = el.kind === 'note' ? 20 : 22
    ctx.fillStyle = el.bgColor || '#fffdfa'
    roundRectPath(ctx, x, y, el.width, el.height, el.radius ?? (el.kind === 'note' ? 6 : 16))
    ctx.fill()
    ctx.shadowColor = 'transparent'
    if (el.borderWidth && el.borderColor) {
      ctx.strokeStyle = el.borderColor
      ctx.lineWidth = el.borderWidth
      ctx.stroke()
    }
    if (el.kind === 'card' && el.accentColor) {
      ctx.fillStyle = el.accentColor
      roundRectPath(ctx, x, y, el.width, 5, 3)
      ctx.fill()
    }
    let cursorY = y + pad
    if (el.kicker) {
      ctx.fillStyle = el.accentColor || '#b8292f'
      ctx.font = `700 10px ${FONT_FAMILY_CSS.sans}`
      ctx.textAlign = 'left'
      ctx.fillText(el.kicker.toUpperCase(), x + pad, cursorY + 9)
      cursorY += 24
    }
    if (el.text) {
      const fs = el.fontSize ?? (el.kind === 'note' ? 16 : 23)
      const weight = el.fontWeight ?? (el.kind === 'note' ? 400 : 600)
      const fam = FONT_FAMILY_CSS[el.fontFamily || (el.kind === 'note' ? 'sans' : 'serif')]
      ctx.fillStyle = el.color || '#1a1817'
      ctx.font = `${el.italic ? 'italic ' : ''}${weight} ${fs}px ${fam}`
      ctx.textAlign = el.align || 'left'
      const tx = el.align === 'center' ? 0 : el.align === 'right' ? x + el.width - pad : x + pad
      const lines = wrapText(ctx, el.text, el.width - pad * 2)
      const lh = fs * 1.28
      for (const line of lines) {
        if (cursorY + lh > y + el.height - 10) break
        ctx.fillText(line, tx, cursorY + fs * 0.85)
        cursorY += lh
      }
      cursorY += 8
    }
    if (el.subtext) {
      ctx.fillStyle = el.color || '#615953'
      ctx.globalAlpha = (el.opacity ?? 1) * 0.78
      ctx.font = `400 13px ${FONT_FAMILY_CSS.sans}`
      ctx.textAlign = 'left'
      const lines = wrapText(ctx, el.subtext, el.width - pad * 2)
      for (const line of lines) {
        if (cursorY + 18 > y + el.height - 10) break
        ctx.fillText(line, x + pad, cursorY + 11)
        cursorY += 18
      }
    }
  } else if (el.kind === 'text') {
    if (el.bgColor && el.bgColor !== 'transparent') {
      ctx.fillStyle = el.bgColor
      roundRectPath(ctx, x, y, el.width, el.height, el.radius ?? 10)
      ctx.fill()
    }
    ctx.shadowColor = 'transparent'
    const fs = el.fontSize ?? 32
    const fam = FONT_FAMILY_CSS[el.fontFamily || 'serif']
    ctx.fillStyle = el.color || '#1a1817'
    ctx.font = `${el.italic ? 'italic ' : ''}${el.fontWeight ?? 600} ${fs}px ${fam}`
    const align = el.align || 'left'
    ctx.textAlign = align
    const raw = el.uppercase ? (el.text || '').toUpperCase() : (el.text || '')
    const padX = el.bgColor && el.bgColor !== 'transparent' ? 14 : 4
    const lines = wrapText(ctx, raw, el.width - padX * 2)
    const lh = fs * 1.18
    const totalH = lines.length * lh
    let ly = -totalH / 2 + fs * 0.86
    const tx = align === 'center' ? 0 : align === 'right' ? x + el.width - padX : x + padX
    for (const line of lines) {
      ctx.fillText(line, tx, ly)
      ly += lh
    }
  } else if (el.kind === 'image' && el.src) {
    const isPolaroid = el.frame === 'polaroid'
    const pad = isPolaroid ? 12 : 0
    const bottomPad = isPolaroid ? 42 : 0
    if (isPolaroid) {
      ctx.fillStyle = '#fffdfa'
      roundRectPath(ctx, x, y, el.width, el.height, 4)
      ctx.fill()
      ctx.shadowColor = 'transparent'
    }
    const ix = x + pad
    const iy = y + pad
    const iw = el.width - pad * 2
    const ih = el.height - pad - bottomPad

    const img = await loadImage(el.src)
    ctx.save()
    if (el.frame === 'circle') {
      ctx.beginPath()
      ctx.ellipse(0, 0, iw / 2, ih / 2, 0, 0, Math.PI * 2)
      ctx.clip()
    } else if (el.frame === 'arch') {
      const r = iw / 2
      ctx.beginPath()
      ctx.moveTo(ix, iy + ih)
      ctx.lineTo(ix, iy + r)
      ctx.arc(ix + r, iy + r, r, Math.PI, 0, false)
      ctx.lineTo(ix + iw, iy + ih)
      ctx.closePath()
      ctx.clip()
    } else {
      roundRectPath(ctx, ix, iy, iw, ih, el.frame === 'plain' || isPolaroid ? 2 : el.radius ?? 14)
      ctx.clip()
    }
    if (img) {
      drawCoverImage(ctx, img, ix, iy, iw, ih)
    } else {
      skippedExternal = true
      ctx.fillStyle = '#efe6da'
      ctx.fillRect(ix, iy, iw, ih)
    }
    ctx.restore()

    if (isPolaroid && el.caption) {
      ctx.fillStyle = '#332f2c'
      ctx.font = `italic 14px ${FONT_FAMILY_CSS.serif}`
      ctx.textAlign = 'center'
      ctx.fillText(el.caption, 0, y + el.height - 16)
    }
  } else if (el.kind === 'sticker' && canvasRoot) {
    const svgEl = canvasRoot.querySelector(`[data-vision-el="${CSS.escape(el.id)}"] svg`)
    if (svgEl) {
      const serialized = new XMLSerializer().serializeToString(svgEl)
      const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`
      const img = await loadImage(svgUrl)
      if (img) {
        ctx.drawImage(img, x, y, el.width, el.height)
      }
    }
  }

  ctx.restore()
  return skippedExternal
}

export async function exportBoardAsPng(
  board: VisionBoard,
  canvasRoot: HTMLElement | null,
): Promise<{ skippedExternal: boolean }> {
  const scale = 2
  const canvas = document.createElement('canvas')
  canvas.width = board.width * scale
  canvas.height = board.height * scale
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas export is not supported in this browser.')
  ctx.scale(scale, scale)

  // Background
  ctx.fillStyle = board.background.color || '#f8f3ea'
  ctx.fillRect(0, 0, board.width, board.height)

  if (board.background.type === 'gradient' && board.background.gradient) {
    const grad = parseLinearGradient(ctx, board.background.gradient, board.width, board.height)
    if (grad) {
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, board.width, board.height)
    }
  }

  let skippedExternal = false
  if (board.background.type === 'image' && board.background.imageUrl) {
    const bgImg = await loadImage(board.background.imageUrl)
    if (bgImg) {
      drawCoverImage(ctx, bgImg, 0, 0, board.width, board.height)
      if (board.background.overlay) {
        ctx.fillStyle = `rgba(18, 15, 14, ${board.background.overlay})`
        ctx.fillRect(0, 0, board.width, board.height)
      }
    } else {
      skippedExternal = true
    }
  }

  drawPattern(ctx, board)

  for (const el of board.elements) {
    if (el.hidden) continue
    const skipped = await drawElement(ctx, el, canvasRoot)
    if (skipped) skippedExternal = true
  }

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) {
    throw new Error('Could not export image — one external photo may block downloads.')
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const safeName = board.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'vision-board'
  link.href = url
  link.download = `${safeName}.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)

  return { skippedExternal }
}
