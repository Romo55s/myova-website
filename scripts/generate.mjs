import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { render } from '../.ssr/render.js'
const template = await readFile('dist/index.html', 'utf8')
const domain = process.env.SITE_ORIGIN ? new URL(process.env.SITE_ORIGIN).origin : ''
for (const editorial of [false, true]) {
  const dir = editorial ? 'dist/editorial' : 'dist'
  await mkdir(dir, { recursive: true })
  const { html, schema } = render()
  const path = editorial ? '/editorial/' : '/'
  const canonical = domain
    ? '<link rel="canonical" href="' +
      domain +
      path +
      '"><meta property="og:url" content="' +
      domain +
      path +
      '">'
    : ''
  const robots = editorial ? '<meta name="robots" content="noindex">' : ''
  await writeFile(
    dir + '/index.html',
    template
      .replace('content="/media/share.jpg"', 'content="' + domain + '/media/share.jpg"')
      .replace(
        '</head>',
        canonical +
          robots +
          '<script type="application/ld+json">' +
          JSON.stringify(schema).replaceAll('<', '\\u003c') +
          '</script></head>',
      )
      .replace('<div id="root"></div>', () => '<div id="root">' + html + '</div>'),
  )
}
