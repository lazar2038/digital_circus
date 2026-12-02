const paths: Record<string,string> = {
  circle:'M12 2 A10 10 0 1 1 11.99 2 M12 9 A3 3 0 1 1 11.99 9',
  play:'M8 5 L20 12 L8 19 Z', quest:'M5 7 Q3 7 3 10 L3 15 Q3 17 5 17 L8 17 L12 14 L16 17 L19 17 Q21 17 21 14 L21 10 Q21 7 18 7 Z M7 12 L9 12 M15 12 L17 12',
  pause:'M9 5 L9 19 M15 5 L15 19', sound:'M3 9 L7 9 L12 5 L12 19 L7 15 L3 15 Z M15 8 Q20 12 15 16 M18 5 Q25 12 18 19', mute:'M3 9 L7 9 L12 5 L12 19 L7 15 L3 15 Z M16 9 L22 15 M22 9 L16 15',
  hint:'M8 15 Q5 12 6 8 Q9 3 14 5 Q20 8 17 13 L15 16 M9 17 L15 17 M10 20 L14 20 M12 1 L12 2 M3 8 L1 7 M21 8 L23 7',
  honk:'M3 16 Q0 12 5 11 L9 11 L18 5 L18 18 L9 14 Q8 21 4 19 Q2 18 3 16 M21 8 L23 7 M21 12 L23 12 M21 16 L23 17',
  gate:'M3 20 L3 5 L7 5 L7 8 L10 8 L10 4 L14 4 L14 8 L17 8 L17 5 L21 5 L21 20 M8 20 L8 14 Q12 9 16 14 L16 20 M3 20 L21 20',
  tracks:'M5 21 Q10 14 9 10 Q7 7 9 3 M15 21 Q20 14 19 10 Q17 7 19 3 M11 17 L13 14 M13 11 L13 8 M13 6 L14 4',
  cloud:'M5 18 Q1 18 2 14 Q2 11 6 11 Q6 5 11 5 Q16 5 17 10 Q22 9 22 14 Q22 18 18 18 Z',
  cube:'M12 2 L21 7 L21 17 L12 22 L3 17 L3 7 Z M3 7 L12 12 L21 7 M12 12 L12 22',
  drop:'M12 3 Q15 8 19 13 Q22 20 14 22 Q5 23 5 16 Q5 12 12 3 Z M9 15 Q8 18 11 19',
  voice:'M4 4 L20 4 L20 16 L12 16 L7 21 L7 16 L4 16 Z M8 10 L8 10 M12 10 L12 10 M16 10 L16 10',
  replay:'M5 9 Q7 3 14 4 Q21 5 21 12 Q21 20 13 20 Q7 20 5 15 M4 4 L4 10 L10 10',
  door:'M5 21 L5 4 L18 4 L18 21 M5 4 L15 2 L15 21 L5 21 M11 12 L11 12',
  eye:'M2 12 Q12 0 22 12 Q12 24 2 12 Z M12 8 C6 8 6 16 12 16 C18 16 18 8 12 8 Z',
  hills:'M2 18 Q5 8 10 14 Q13 3 18 10 L22 18 Z',
  wiper:'M3 18 Q3 5 12 5 Q21 5 21 18 Z M8 17 L17 9 M13 7 L18 10',
  bridge:'M2 18 L5 18 Q12 5 19 18 L22 18 M2 11 L22 11 M5 8 L5 15 M19 8 L19 15',
  hat:'M2 16 Q8 20 19 16 Q24 14 19 12 Q17 12 16 13 L16 7 Q16 4 12 6 Q8 4 7 7 L6 13 Q0 14 2 16 Z M7 12 Q12 14 16 12',
  hand:'M8 19 Q4 17 3 12 Q3 10 5 10 L8 13 L8 5 Q9 3 11 5 L11 10 L12 3 Q14 2 15 4 L15 10 L17 6 Q19 5 19 8 L18 12 L20 10 Q22 10 21 13 L18 18 Q14 23 8 19 Z',
  rail:'M4 20 L4 10 Q4 5 8 5 L17 5 Q20 5 20 9 L20 20 M4 12 L20 12',
  mirror:'M6 3 L18 3 L18 18 L6 18 Z M12 18 L12 22 M8 22 L16 22 M8 13 L14 7 M12 14 L16 10',
  board:'M3 6 L20 6 L20 18 L3 18 Z M3 12 L20 12 M9 6 L9 18 M15 6 L15 18',
  tap:'M8 3 L15 3 M12 3 L12 7 M3 8 L16 8 Q21 8 21 12 L21 14 L16 14 L16 12 L3 12 M18 17 Q22 22 18 22 Q14 22 18 17 Z',
  house:'M2 11 L12 3 L22 11 M5 9 L5 21 L19 21 L19 9 M10 21 L10 15 L14 15 L14 21',
  star:'M12 2 L15 8 L22 9 L17 14 L18 21 L12 18 L6 21 L7 14 L2 9 L9 8 Z',
  mark:'M6 21 L6 3 M6 4 L20 4 L16 8 L20 12 L6 12',
  bulb:'M7 18 Q4 14 8 10 L10 4 L14 4 L16 10 Q20 14 17 18 Q12 23 7 18 Z M10 14 L10 14',
  exit:'M4 3 L15 3 L15 8 M15 16 L15 21 L4 21 Z M11 12 L22 12 M18 8 L22 12 L18 16',
  check:'M5 12 L10 17 L20 6',
}

export function drawIcon(canvas: HTMLCanvasElement, name: string, color = '#ffe4a5') {
  const ctx = canvas.getContext('2d')!
  const d = canvas.width
  ctx.clearRect(0,0,d,d)
  ctx.save()
  ctx.scale(d/24,d/24)
  const path = new Path2D(paths[name] ?? paths.star)
  ctx.lineWidth = 1.8
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.strokeStyle = ctx.fillStyle = color
  if (name === 'play') ctx.fill(path)
  ctx.stroke(path)
  ctx.restore()
}
export function icon(el: HTMLElement, name: string, color?: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 72
  canvas.className = 'icon'
  canvas.setAttribute('aria-hidden','true')
  drawIcon(canvas,name,color ?? getComputedStyle(el).color)
  el.replaceChildren(canvas)
}
