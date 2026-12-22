import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { AxeBuilder } from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'
const profile = JSON.parse(await readFile('myova_perfil.json', 'utf8'))
const origin = process.env.PREVIEW_URL || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
try {
  for (const path of ['', 'editorial/']) {
    const context = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await context.newPage()
    page.setDefaultTimeout(5000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' })
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.locator('.space-carousel-stage canvas[aria-hidden="true"]').count(), 1)
    const serviceTabs = page.locator('.features9-tab')
    const listedServices = []
    for (let index = 0; index < (await serviceTabs.count()); index += 1) {
      await serviceTabs.nth(index).click()
      listedServices.push(...(await page.locator('.features9-panel li').allTextContents()))
    }
    assert.deepEqual(listedServices.sort(), [...profile.servicios.lista_publicada].sort())
    await serviceTabs.last().focus()
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction(
      () => document.querySelectorAll('.features9-tab')[0]?.getAttribute('aria-selected') === 'true',
    )
    assert.equal(await serviceTabs.first().getAttribute('aria-selected'), 'true')
    assert.equal(
      await page
        .locator('a[href^="#"]')
        .evaluateAll((links) => links.every((a) => !!document.getElementById(a.hash.slice(1)))),
      true,
    )
    assert.equal(await page.locator('h1').count(), 1)
    const faqText = await page.locator('#preguntas').innerText()
    assert.match(faqText, /¿Cómo solicito una valoración\?/)
    assert.doesNotMatch(faqText, /[ÃÂ]/)
    const mapSrc = await page.locator('.location-map iframe').getAttribute('src')
    assert.ok(mapSrc)
    assert.equal(new URL(mapSrc).searchParams.get('q'), profile.ubicacion.direccion_publicada)
    assert.match(
      await page.locator('.booking-info-card[href^="https://wa.me/"]').getAttribute('href'),
      /^https:\/\/wa.me\/524493939609$/,
    )
    for (const width of [375, 390, 768, 1024, 1440, 1920, 320]) {
      await page.setViewportSize({ width, height: 900 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      if ([390, 1440].includes(width)) {
        const { violations } = await new AxeBuilder({ page }).analyze()
        assert.deepEqual(
          violations.map((v) => [v.id, v.nodes[0].target]),
          [],
        )
      }
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' })
    await page.keyboard.press('Tab')
    assert.ok(await page.locator('.skip:focus').count())
    await page.locator('.rb-menu-trigger').first().click()
    assert.ok(await page.locator('#myova-navigation-menu[role="dialog"]').count())
    await page.keyboard.press('Escape')
    await page.waitForSelector('#myova-navigation-menu', { state: 'detached' })
    await page.locator('.rb-menu-trigger').first().click()
    await page.locator('#myova-navigation-menu a[href="#servicios"]').click()
    await page.waitForFunction(() => window.location.hash === '#servicios')
    await page.waitForSelector('#myova-navigation-menu', { state: 'detached' })
    const faqTabs = page.locator('.faq11-tab')
    await faqTabs.nth(1).click()
    await page.waitForFunction(
      () => document.querySelectorAll('.faq11-tab')[1]?.getAttribute('aria-selected') === 'true',
    )
    assert.equal(await page.locator('.faq11-mobile-answer').count(), 1)
    await page.locator('.hero .button').click()
    await page.waitForURL('**/#cita')
    assert.equal(await page.locator('header.rb-header').evaluate((el) => el.getBoundingClientRect().top), 0)
    assert.ok(
      await page
        .locator('#cita')
        .evaluate(
          (el) =>
            el.getBoundingClientRect().top >= document.querySelector('header.rb-header').offsetHeight - 1,
        ),
    )
    const activeReel = page.locator('.gradient-carousel__card[data-active]').first()
    await activeReel.scrollIntoViewIfNeeded()
    await activeReel.click()
    assert.equal(await page.locator('.reel-dialog[open]').count(), 1)
    assert.equal(await page.locator('.reel-dialog video[autoplay]').count(), 1)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('.reel-dialog[open]').count(), 0)
    if (!path) {
      const motionContext = await browser.newContext({ reducedMotion: 'no-preference' })
      const motionPage = await motionContext.newPage()
      await motionPage.goto(origin, { waitUntil: 'domcontentloaded' })
      const hoverReel = motionPage.locator('.gradient-carousel__card[data-active]').first()
      await hoverReel.scrollIntoViewIfNeeded()
      await hoverReel.hover()
      await motionPage.waitForFunction(() => document.querySelectorAll('.gradient-carousel__video').length === 1)
      assert.equal(await motionPage.locator('.gradient-carousel__video').evaluate((video) => video.muted), true)
      await motionPage.waitForFunction(() => !document.querySelector('.gradient-carousel__video')?.paused)
      await motionContext.close()
    }
    await page.locator('header .bar > .logo').click()
    assert.equal(await page.evaluate(() => scrollY), 0)
    console.log('Verified', path || '/')
    await context.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
