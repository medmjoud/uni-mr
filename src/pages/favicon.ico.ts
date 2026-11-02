import type { APIRoute } from 'astro'
import sharp from 'sharp'
import { doorMarkSvg } from '@/lib/brand'

const SIZES = [16, 32, 48]

// Browsers, crawlers and link previews ask for /favicon.ico even when the page names an SVG icon.
// An .ico file can hold PNG images directly: a 6-byte header, a 16-byte entry per image, then the PNGs.
export const GET: APIRoute = async () => {
  const pngs = await Promise.all(
    SIZES.map((size) =>
      sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${doorMarkSvg()}</svg>`))
        .png()
        .toBuffer(),
    ),
  )

  const header = Buffer.alloc(6 + 16 * SIZES.length)
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(SIZES.length, 4)
  let offset = header.length
  SIZES.forEach((size, i) => {
    const entry = 6 + 16 * i
    header.writeUInt8(size, entry) // width
    header.writeUInt8(size, entry + 1) // height
    header.writeUInt16LE(1, entry + 4) // colour planes
    header.writeUInt16LE(32, entry + 6) // bits per pixel
    header.writeUInt32LE(pngs[i].length, entry + 8)
    header.writeUInt32LE(offset, entry + 12)
    offset += pngs[i].length
  })

  return new Response(new Uint8Array(Buffer.concat([header, ...pngs])), { headers: { 'Content-Type': 'image/x-icon' } })
}
