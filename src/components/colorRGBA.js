const toChannels = parts => {
  if (parts.length !== 3 && parts.length !== 4) return null
  const channels = parts.map(part => {
    // Number('') is 0, so an empty part needs its own rejection.
    if (typeof part === 'string')
      return part.trim() === '' ? Number.NaN : Number(part)
    return part
  })
  const valid = channels.every(
    c => typeof c === 'number' && Number.isFinite(c) && c >= 0 && c <= 1,
  )
  return valid ? channels : null
}

// The browser decides what a valid CSS color is: an invalid value does not
// stick when assigned to a style property.
const isCSSColor = value => {
  const probe = document.createElement('span').style
  probe.color = value
  return probe.color !== ''
}

/**
 * Convert a color given by the host into a CSS color string.
 *
 * Two forms are accepted:
 *  - EasyEyes RGBA: red, green, blue and alpha, each from 0 to 1, as a
 *    comma-separated string ('0.94,0.94,0.94,1') or an array
 *    ([0.94, 0.94, 0.94, 1]). Alpha may be left out and defaults to 1.
 *  - Any CSS color string ('rgba(240, 240, 240, 1)', '#eee', 'white'). Here
 *    the channels follow CSS, so red, green and blue go from 0 to 255.
 *
 * Returns null when the value is not a usable color.
 */
export const colorRGBAToCSS = value => {
  let parts = null
  if (Array.isArray(value)) parts = value
  else if (typeof value === 'string' && value.includes(','))
    parts = value.split(',')

  const channels = parts && toChannels(parts)
  if (channels) {
    const [r, g, b, a = 1] = channels
    const to255 = c => Math.round(c * 255)
    return `rgba(${to255(r)}, ${to255(g)}, ${to255(b)}, ${a})`
  }

  if (typeof value !== 'string') return null
  const css = value.trim()
  return css !== '' && isCSSColor(css) ? css : null
}
