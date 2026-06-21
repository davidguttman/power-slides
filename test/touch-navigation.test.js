const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const root = path.resolve(__dirname, '..')

test('CommonJS touchend navigation uses changedTouches clientX when layerX is absent', async function () {
  const PS = require(path.join(root, 'index.js'))
  assertTouchendNavigation(PS)
})

test('ESM touchend navigation uses changedTouches clientX when layerX is absent', async function () {
  const mod = await import(pathToFileURL(path.join(root, 'index.mjs')).href + '?touch-navigation=' + Date.now())
  assertTouchendNavigation(mod.default)
})

function assertTouchendNavigation (PS) {
  global.window = {
    innerWidth: 1000,
    location: { hash: '#/2' }
  }
  PS.slides = ['one', 'two', 'three']

  PS.onTouchend({ changedTouches: [{ clientX: 900 }] })
  assert.equal(global.window.location.hash, '/3', 'right-side Android/Chrome touch advances')

  global.window.location.hash = '#/2'
  PS.onTouchend({ changedTouches: [{ clientX: 100 }] })
  assert.equal(global.window.location.hash, '/1', 'left-side Android/Chrome touch goes back')

  global.window.location.hash = '#/2'
  PS.onTouchend({ layerX: 900, changedTouches: [{ clientX: 100 }] })
  assert.equal(global.window.location.hash, '/3', 'existing layerX behavior remains preferred')

  global.window.location.hash = '#/2'
  PS.onTouchend({ changedTouches: [{ clientX: 500 }] })
  assert.equal(global.window.location.hash, '#/2', 'middle touch keeps existing threshold behavior')
}
