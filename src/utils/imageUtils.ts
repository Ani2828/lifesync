export const INSPIRATION_MODULES = [
  'Today',
  'Plans',
  'Health',
  'Money',
  'Family & Friends',
  'Library',
  'Journal & Growth',
  'Vision Board',
  'Calendar & Reminders',
  'Analytics',
]

export const isValidHttpUrl = (value: string) => {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export const isImageSource = (value: string) =>
  value.startsWith('data:image/') || isValidHttpUrl(value)

/** Detects common webpage links pasted into an Image URL input instead of a direct image URL. */
export function getImageUrlIssue(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null
  if (value.startsWith('data:image/')) return null
  if (!isValidHttpUrl(value)) {
    return 'Enter a full image address starting with https://'
  }
  try {
    const parsed = new URL(value)
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    const path = parsed.pathname.toLowerCase()

    if (host === 'pin.it' || (host.endsWith('pinterest.com') && !host.startsWith('i.'))) {
      return 'This is a Pinterest page link, not an image file. Right-click the Pin photo → “Copy image address” (starts with i.pinimg.com), or use the Upload tab.'
    }
    if (host === 'google.com' && (path.startsWith('/imgres') || path.startsWith('/url'))) {
      return 'This is a Google redirect link. Open the image and copy its direct image address, or download & use Upload.'
    }
    if (host === 'instagram.com' || (host === 'unsplash.com' && path.startsWith('/photos/')) || (host === 'pexels.com' && path.startsWith('/photo/'))) {
      return 'This looks like a webpage URL rather than a direct image file. Right-click the photo → “Copy image address”, or switch to Upload.'
    }
  } catch {
    return 'Enter a valid image URL starting with https://'
  }
  return null
}

/** Resizes & compresses uploaded images client-side so they stay fast in localStorage and Supabase sync. */
export function compressImageFile(file: File, maxWidth = 880, quality = 0.8, preserveTransparency = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that image file.'))
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : ''
      if (!src) {
        reject(new Error('Could not read that image file.'))
        return
      }
      const img = new Image()
      img.onerror = () => reject(new Error('That file could not be loaded as an image.'))
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(1, img.width))
        const width = Math.max(1, Math.round(img.width * scale))
        const height = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(src)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        const mime = preserveTransparency && (file.type === 'image/png' || file.type === 'image/webp') ? 'image/webp' : 'image/jpeg'
        resolve(canvas.toDataURL(mime, quality))
      }
      img.src = src
    }
    reader.readAsDataURL(file)
  })
}
