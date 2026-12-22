const assert = require('node:assert/strict')

/**
 * Custom background and text colors for the distance / head-rotation nudger:
 * the trackDistance options nudgerBackgroundColorRGBA and nudgerTextColorRGBA,
 * and the setters that change the colors, also while a nudger is showing.
 */
describe('Nudger colors', function () {
  const RC = require('../src/index.js').default
  const { colorRGBAToCSS } = require('../src/components/colorRGBA')

  // _addNudger reads the language direction, which only exists after init().
  function instance() {
    const rc = Object.create(RC)
    Object.defineProperties(rc, { L: { value: 'en' }, LD: { value: 'ltr' } })
    rc._nudger = { element: null, nudgerPaused: false }
    return rc
  }

  afterEach(function () {
    RC._removeNudger()
    RC.setNudgerBackgroundColorRGBA(null)
    RC.setNudgerTextColorRGBA(null)
  })

  describe('colorRGBAToCSS', function () {
    it('converts EasyEyes RGBA (each channel 0 to 1) to a CSS color', function () {
      assert.equal(colorRGBAToCSS('1,1,1,1'), 'rgba(255, 255, 255, 1)')
      assert.equal(
        colorRGBAToCSS(' 0, 0.5 ,1 , 0.25 '),
        'rgba(0, 128, 255, 0.25)',
      )
      assert.equal(colorRGBAToCSS([0, 0, 0, 0.5]), 'rgba(0, 0, 0, 0.5)')
      assert.equal(
        colorRGBAToCSS(['0.2', '0.4', '0.6', '1']),
        'rgba(51, 102, 153, 1)',
      )
    })

    it('defaults alpha to 1', function () {
      assert.equal(colorRGBAToCSS('0,0,0'), 'rgba(0, 0, 0, 1)')
      assert.equal(colorRGBAToCSS([1, 1, 1]), 'rgba(255, 255, 255, 1)')
    })

    it('passes CSS color strings through', function () {
      assert.equal(
        colorRGBAToCSS('rgba(255, 0, 0, 0.5)'),
        'rgba(255, 0, 0, 0.5)',
      )
      assert.equal(colorRGBAToCSS(' #eee '), '#eee')
      assert.equal(colorRGBAToCSS('white'), 'white')
    })

    it('rejects what is not a color', function () {
      // A bare tuple is EasyEyes RGBA, so 0 to 255 values are out of range.
      for (const bad of [
        '255,255,255,1',
        [255, 255, 255, 1],
        '0,0',
        '0,0,0,0,0',
        '0,,0,1',
        [0, 0, Number.NaN, 1],
        'notacolor',
        '',
        42,
        {},
        null,
        undefined,
      ])
        assert.equal(
          colorRGBAToCSS(bad),
          null,
          `rejects ${JSON.stringify(bad)}`,
        )
    })
  })

  describe('nudger element', function () {
    it('keeps the default look when no color is set', function () {
      const rc = instance()
      const nudger = rc._addNudger('Move closer')

      const expected = document.createElement('div')
      expected.style.background = RC.params.backgroundColor
      assert.equal(nudger.style.background, expected.style.background)
      assert.equal(nudger.style.color, '')
      assert.ok(!nudger.classList.contains('rc-nudger-custom-text'))
    })

    it('opens with the colors set beforehand', function () {
      const rc = instance()
      rc.setNudgerBackgroundColorRGBA('0,0,0,1')
      rc.setNudgerTextColorRGBA([1, 1, 1, 1])
      const nudger = rc._addNudger('Move closer')

      assert.equal(nudger.style.background, 'rgb(0, 0, 0)')
      assert.equal(nudger.style.color, 'rgb(255, 255, 255)')
      assert.ok(nudger.classList.contains('rc-nudger-custom-text'))
    })

    it('recolors a nudger that is already showing', function () {
      const rc = instance()
      const nudger = rc._addNudger('Move closer')

      assert.equal(
        rc.setNudgerBackgroundColorRGBA('rgba(10, 20, 30, 0.5)'),
        'rgba(10, 20, 30, 0.5)',
      )
      assert.equal(rc.setNudgerTextColorRGBA('1,0,0,1'), 'rgba(255, 0, 0, 1)')
      assert.equal(nudger.style.background, 'rgba(10, 20, 30, 0.5)')
      assert.equal(nudger.style.color, 'rgb(255, 0, 0)')
    })

    it('null restores the default', function () {
      const rc = instance()
      rc.setNudgerBackgroundColorRGBA('0,0,0,1')
      rc.setNudgerTextColorRGBA('1,1,1,1')
      const nudger = rc._addNudger('Move closer')

      assert.equal(rc.setNudgerBackgroundColorRGBA(null), null)
      assert.equal(rc.setNudgerTextColorRGBA(null), null)

      const expected = document.createElement('div')
      expected.style.background = RC.params.backgroundColor
      assert.equal(nudger.style.background, expected.style.background)
      assert.equal(nudger.style.color, '')
      assert.ok(!nudger.classList.contains('rc-nudger-custom-text'))
    })

    it('ignores an invalid value and keeps the current color', function () {
      const rc = instance()
      rc.setNudgerBackgroundColorRGBA('0,0,0,1')
      const nudger = rc._addNudger('Move closer')

      const origWarn = console.warn
      console.warn = () => {}
      try {
        assert.equal(
          rc.setNudgerBackgroundColorRGBA('255,255,255,1'),
          'rgba(0, 0, 0, 1)',
        )
      } finally {
        console.warn = origWarn
      }
      assert.equal(nudger.style.background, 'rgb(0, 0, 0)')
    })
  })

  // The nudger's buttons must use only the nudger's two colors. That lives in
  // CSS, which mocha cannot render, so this pins the rule: no fill, label and
  // outline in the inherited text color, and an id selector so it outranks
  // the gray fill in buttons.scss. (The recalibrate button then overrides the
  // fill and the outline: see test/nudgerRecalibrateButton.test.js.)
  describe('nudger buttons', function () {
    it('have no fill and take label and outline from the text color', function () {
      const scss = require('node:fs').readFileSync(
        require('node:path').join(__dirname, '../src/css/distance.scss'),
        'utf8',
      )
      const m = /#calibration-nudger \.rc-button\s*\{[^}]*/.exec(scss)
      assert.ok(m, 'button rule found')
      assert.match(m[0], /background:\s*transparent\s*!important/)
      assert.match(m[0], /color:\s*inherit\s*!important/)
      assert.match(m[0], /border:[^;]*solid\s+currentColor\s*!important/)
    })
  })

  describe('trackDistance options', function () {
    // Drive trackDistance through its reconfigure-only branch, which returns
    // before any camera or calibration work (same stubs as the re-track test
    // in nudgerInputBlock.test.js).
    async function trackDistanceReconfigure(options) {
      const saved = {
        checkInitialized: RC.checkInitialized,
        fully: RC._distanceTrackingFullyInitialized,
        showVideo: RC.showVideo,
        showNearPoint: RC.showNearPoint,
        showFaceOverlay: RC.showFaceOverlay,
        environmentData: RC._environmentData,
        gazeCheck: RC.gazeTracker.checkInitialized,
        webgazer: RC.gazeTracker.webgazer,
        callback: RC.gazeTracker.defaultDistanceTrackCallback,
      }
      RC.gazeTracker.checkInitialized = () => true
      RC.checkInitialized = () => true
      RC._distanceTrackingFullyInitialized = true
      RC.showVideo = () => {}
      RC.showNearPoint = () => {}
      RC.showFaceOverlay = () => {}
      RC._environmentData = [{ value: { deviceType: 'desktop' }, timestamp: 0 }]
      RC.gazeTracker.webgazer = {
        getTracker: () => ({ modelLoaded: true, loadModel: async () => {} }),
      }
      try {
        await RC.trackDistance(options, null, () => {})
      } finally {
        RC.gazeTracker.checkInitialized = saved.gazeCheck
        RC.checkInitialized = saved.checkInitialized
        RC._distanceTrackingFullyInitialized = saved.fully
        RC.showVideo = saved.showVideo
        RC.showNearPoint = saved.showNearPoint
        RC.showFaceOverlay = saved.showFaceOverlay
        RC._environmentData = saved.environmentData
        RC.gazeTracker.webgazer = saved.webgazer
        RC.gazeTracker.defaultDistanceTrackCallback = saved.callback
      }
    }

    it('sets the colors from the options', async function () {
      await trackDistanceReconfigure({
        nudgerBackgroundColorRGBA: '0,0,0,1',
        nudgerTextColorRGBA: 'rgba(255, 255, 255, 1)',
      })
      assert.deepEqual(RC._nudgerColors, {
        background: 'rgba(0, 0, 0, 1)',
        text: 'rgba(255, 255, 255, 1)',
      })
    })

    it('leaves colors alone when the options are not passed', async function () {
      RC.setNudgerBackgroundColorRGBA('0,0,0,1')
      RC.setNudgerTextColorRGBA('1,1,1,1')
      await trackDistanceReconfigure({})
      assert.deepEqual(RC._nudgerColors, {
        background: 'rgba(0, 0, 0, 1)',
        text: 'rgba(255, 255, 255, 1)',
      })
    })

    it('a null option restores the default', async function () {
      RC.setNudgerBackgroundColorRGBA('0,0,0,1')
      await trackDistanceReconfigure({ nudgerBackgroundColorRGBA: null })
      assert.equal(RC._nudgerColors.background, null)
    })

    it('recalibrating does not bring back the colors of the original options', async function () {
      this.timeout(20000)
      const trackingConfig = {
        options: {
          nudgerBackgroundColorRGBA: '1,1,1,1', // STALE, from the original call
          nudgerTextColorRGBA: '0,0,0,1',
        },
        callbackStatic: null,
        callbackTrack: null,
      }
      const origEnd = RC.endDistance
      const origAddBg = RC._addBackground
      const origTrack = RC.trackDistance
      let trackedOptions = null
      RC.endDistance = () => RC
      RC._addBackground = () => {}
      RC.trackDistance = async (options, _callbackStatic, callbackTrack) => {
        trackedOptions = options
        callbackTrack({ value: 60 }) // first live frame ends the recalibration scope
      }
      try {
        await RC._restartViewingDistanceTracking(trackingConfig)
      } finally {
        RC.endDistance = origEnd
        RC._addBackground = origAddBg
        RC.trackDistance = origTrack
      }
      assert.equal(trackedOptions.nudgerBackgroundColorRGBA, undefined)
      assert.equal(trackedOptions.nudgerTextColorRGBA, undefined)
    })
  })
})
