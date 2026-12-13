const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const root = path.resolve(__dirname, '..')

test('CommonJS touchend navigation handles taps and swipes', async function () {
  const PS = require(path.join(root, 'index.js'))
  assertTouchendNavigation(PS)
})

test('ESM touchend navigation handles taps and swipes', async function () {
  const mod = await import(pathToFileURL(path.join(root, 'index.mjs')).href + '?touch-navigation=' + Date.now())
  assertTouchendNavigation(mod.default)
})

function assertTouchendNavigation (PS) {
  global.window = {
    innerWidth: 1000,
    location: { hash: '#/2' }
  }
  PS.slides = ['one', 'two', 'three']
  PS.touchStart = null

  function reset () {
    global.window.location.hash = '#/2'
    PS.touchStart = null
  }

  function gesture (from, to, target) {
    PS.onTouchstart({ touches: [{ clientX: from[0], clientY: from[1] }], target })
    PS.onTouchend({ touches: [], changedTouches: [{ clientX: to[0], clientY: to[1] }], target })
  }

  PS.onTouchend({ changedTouches: [{ clientX: 900 }] })
  assert.equal(global.window.location.hash, '/3', 'right-side Android/Chrome touch advances')

  reset()
  PS.onTouchend({ changedTouches: [{ clientX: 100 }] })
  assert.equal(global.window.location.hash, '/1', 'left-side Android/Chrome touch goes back')

  reset()
  PS.onTouchend({ layerX: 0, changedTouches: [{ clientX: 900 }] })
  assert.equal(global.window.location.hash, '/3', 'iOS Safari layerX of 0 does not override the touch position')

  reset()
  PS.onTouchend({ layerX: 900 })
  assert.equal(global.window.location.hash, '/3', 'layerX is still used when no touch point is reported')

  reset()
  PS.onTouchend({ changedTouches: [{ clientX: 500 }] })
  assert.equal(global.window.location.hash, '#/2', 'middle tap does nothing')

  reset()
  PS.onTouchend({})
  assert.equal(global.window.location.hash, '#/2', 'touchend without coordinates does nothing')

  reset()
  gesture([600, 400], [450, 410])
  assert.equal(global.window.location.hash, '/3', 'swipe left in the middle advances')

  reset()
  gesture([400, 400], [560, 390])
  assert.equal(global.window.location.hash, '/1', 'swipe right in the middle goes back')

  reset()
  gesture([900, 300], [910, 600])
  assert.equal(global.window.location.hash, '#/2', 'vertical scroll at the edge does not navigate')

  reset()
  gesture([900, 300], [925, 300])
  assert.equal(global.window.location.hash, '#/2', 'short drag at the edge is neither a tap nor a swipe')

  reset()
  gesture([900, 300], [903, 302])
  assert.equal(global.window.location.hash, '/3', 'tap with slight finger movement at the right edge advances')

  reset()
  const button = { closest: function (selector) { return /button/.test(selector) ? this : null } }
  gesture([950, 680], [950, 680], button)
  assert.equal(global.window.location.hash, '#/2', 'tap on a button is left to the button')

  reset()
  gesture([600, 400], [400, 400], button)
  assert.equal(global.window.location.hash, '#/2', 'swipe starting on a control does not navigate')

  reset()
  const plain = { closest: function () { return null } }
  gesture([600, 400], [400, 400], plain)
  assert.equal(global.window.location.hash, '/3', 'swipe on ordinary slide content advances')

  reset()
  let opened = 0
  const openOptions = PS.openOptions
  PS.openOptions = function () { opened++ }
  PS.onTouchstart({ touches: [{ clientX: 900, clientY: 400 }] })
  PS.touchStart.time -= 700
  PS.onTouchend({ touches: [], changedTouches: [{ clientX: 901, clientY: 400 }] })
  PS.openOptions = openOptions
  assert.equal(opened, 1, 'long press opens options')
  assert.equal(global.window.location.hash, '#/2', 'long press does not navigate')

  reset()
  PS.onTouchstart({ touches: [{ clientX: 600, clientY: 400 }, { clientX: 300, clientY: 400 }] })
  PS.onTouchend({ touches: [{ clientX: 300, clientY: 400 }], changedTouches: [{ clientX: 400, clientY: 400 }] })
  assert.equal(global.window.location.hash, '#/2', 'multi-touch gestures do not navigate')
}
