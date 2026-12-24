/**
 * Guilloché: the interlaced line work engraved on banknotes and cheques.
 * Each curve is one closed path. Drawing it several times, slightly turned or shifted, makes the weave.
 */
const point = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`

/** A flower-shaped ring with `petals` lobes. `depth` (0-1) is how far the lobes cut in. */
export function rosette(radius: number, petals: number, depth: number): string {
  const steps = Math.max(140, petals * 14)
  const points = Array.from({ length: steps }, (_, i) => {
    const t = (i / steps) * Math.PI * 2
    const r = radius * (1 - (depth / 2) * (1 - Math.cos(petals * t)))
    return point(r * Math.cos(t), r * Math.sin(t))
  })
  return `M${points.join('L')}Z`
}

/** A spirograph curve that crosses itself, closing after seven turns. */
export function weave(radius: number, petals: number, depth: number): string {
  const turns = 7
  const speed = petals + 3 / turns
  const steps = turns * Math.max(70, petals * 9)
  const points = Array.from({ length: steps }, (_, i) => {
    const t = (i / steps) * Math.PI * 2 * turns
    const inner = depth * 0.6
    return point(radius * ((1 - inner) * Math.cos(t) + inner * Math.cos(speed * t)), radius * ((1 - inner) * Math.sin(t) - inner * Math.sin(speed * t)))
  })
  return `M${points.join('L')}Z`
}

/** One swell across `width`, built from two sines so it never looks mechanical. */
export function swell(width: number, height: number, waves: number, phase = 0): string {
  const steps = Math.ceil(width / 8)
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const x = (i / steps) * width
    const t = (i / steps) * Math.PI * 2 * waves + phase
    return point(x, height * (0.62 * Math.sin(t) + 0.38 * Math.sin(t * 0.5 + 1.1)))
  })
  return `M${points.join('L')}`
}
