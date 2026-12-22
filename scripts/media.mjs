import { mkdir, readFile, writeFile, copyFile, readdir } from 'node:fs/promises'
import sharp from 'sharp'

const output = 'public/media/'
await mkdir(output, { recursive: true })
const source = 'assets/myova/'
for (const file of [
  'favicon-16.png',
  'favicon-32.png',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
]) {
  await copyFile(source + file, output + file)
}
const runner = sharp(source + 'subject-running.png')
await runner
  .clone()
  .webp({ quality: 94 })
  .toFile(output + 'runner.webp')
const mini = await runner.clone().resize(160).png().toBuffer()
const mark = await readFile(source + 'logo.svg', 'utf8')
const renderedMark = mark.replace('subject-running.png', 'data:image/png;base64,' + mini.toString('base64'))
await writeFile(output + 'logo.svg', renderedMark)
await writeFile(output + 'logo-white.svg', renderedMark.replace(/fill="#[0-9A-Fa-f]{6}"/g, 'fill="#ffffff"'))
const magda = sharp(source + 'magda.png')
for (const width of [640, 960, 1440, 1920]) {
  await magda
    .clone()
    .resize(width)
    .webp({ quality: 88, alphaQuality: 95 })
    .toFile(output + 'magda-' + width + '.webp')
}
const originals = 'design/references/'
const clinicImages = 'assets/myova/consultorio/'
for (const file of [
  '06-fachada-hq.webp',
  '06-letrero-zoom-hq.webp',
  '07-consultorio-hq.webp',
  '08-recepcion-hq.webp',
  '09-espejo-hq.webp',
]) {
  await copyFile(clinicImages + file, output + file)
}
for (const file of await readdir(originals)) {
  const id = parseInt(file, 10)
  if (![2, 4, 6, 7, 8, 9].includes(id)) continue
  const shot = sharp(originals + file)
  const widths = [480, 800, 1024]
  await Promise.all(
    widths.map((width) =>
      shot
        .clone()
        .resize(width)
        .webp({ quality: 83 })
        .toFile(output + id + '-' + width + '.webp'),
    ),
  )
}
const reviewAvatars = {
  mariana: '10-mariana-gonzalez.webp',
  andrea: '11-andrea-martinez.webp',
  luis: '12-luis-hernandez.webp',
  paola: '13-paola-garcia.webp',
  ricardo: '14-ricardo-mendoza.webp',
}
await Promise.all(
  Object.entries(reviewAvatars).map(([name, file]) =>
    sharp(originals + file)
      .resize(160, 160, { fit: 'cover', position: 'attention' })
      .webp({ quality: 86 })
      .toFile(output + 'review-' + name + '.webp'),
  ),
)
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#fafbf8' } })
  .composite([
    {
      input: await sharp(Buffer.from(await readFile(output + 'logo.svg', 'utf8')), { density: 144 })
        .resize(900)
        .trim()
        .png()
        .toBuffer(),
    },
  ])
  .jpeg({ quality: 94 })
  .toFile(output + 'share.jpg')
