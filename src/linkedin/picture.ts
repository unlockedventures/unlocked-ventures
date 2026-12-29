import { readFile } from 'node:fs/promises'
import path from 'node:path'

import type { Payload } from 'payload'
import sharp from 'sharp'

/** LinkedIn takes JPG, PNG and GIF below this many pixels. */
const MAX_PIXELS = 36_152_319
const ACCEPTED = new Set(['jpeg', 'png', 'gif'])

export async function pictureForLinkedin(payload: Payload, filename: string): Promise<Buffer> {
  const { staticDir } = payload.collections.media.config.upload
  const file = await readFile(path.resolve(staticDir ?? 'media', path.basename(filename)))
  const { format, width = 0, height = 0 } = await sharp(file).metadata()
  const tooLarge = width * height > MAX_PIXELS
  if (ACCEPTED.has(format ?? '') && !tooLarge) return file

  const image = sharp(file).rotate().flatten({ background: '#ffffff' })
  if (tooLarge) image.resize({ width: 4096, height: 4096, fit: 'inside' })
  return image.jpeg({ quality: 90 }).toBuffer()
}
