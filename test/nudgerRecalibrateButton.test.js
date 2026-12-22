const assert = require('node:assert/strict')

/**
 * The distance nudger's recalibrate row. Recalibrating mid-session redoes the
 * current block but cannot fix earlier ones, so it must not be inviting: the
 * explanation (RC_distanceTrackingRedo) is plain text, and the only thing to
 * click is a small button with a dim gray fill (RC_RecalibrateDistance).
 */
describe('Nudger recalibrate button', function () {
  const RC = require('../src/index.js').default
  const { phrases } = require('../src/i18n/schema')

  const testPhrases = {
    RC_distanceTrackingGuide: { en: 'You are at [[N11]] cm, not [[N22]] cm.' },
    RC_distanceTrackingMoveCloser: { en: 'Move closer' },
    RC_distanceTrackingMoveFarther: { en: 'Move farther' },
    RC_distanceTrackingRedo: {
      en: 'Problem? If the distance seems <em>terribly</em> wrong, click here to recalibrate it, and restart this block.',
    },
    RC_RecalibrateDistance: { en: '⚠️ Recalibrate Distance' },
    RC_cancel: { en: 'Cancel' },
  }
  let savedPhrases

  // An instance that is 80 cm away while 40 cm is desired: out of range.
  function instance() {
    const rc = Object.create(RC)
    Object.defineProperties(rc, {
      L: { value: 'en' },
      LD: { value: 'ltr' },
      viewingDistanceCm: {
        value: { value: 80, method: RC._CONST.VIEW_METHOD.F },
      },
    })
    rc.checkInitialized = () => true
    rc._nudger = { element: null, nudgerPaused: false }
    rc._distanceTrackNudging = {
      ...RC._distanceTrackNudging,
      distanceCorrecting: null,
      distanceCorrectEnabled: true,
      distanceDesired: 40,
      distanceAllowedRatio: 1.2,
      headRotationCorrecting: null,
      headRotationCorrectingEnabled: false,
    }
    return rc
  }

  let rc

  beforeEach(function () {
    savedPhrases = {}
    for (const key of Object.keys(testPhrases)) {
      savedPhrases[key] = phrases[key]
      phrases[key] = testPhrases[key]
    }
    rc = instance()
  })

  afterEach(function () {
    rc.endNudger() // clears the nudger's interval and removes its element
    try {
      RC.pauseNudger() // drops the input blockers
    } catch (_) {}
    document.body.innerHTML = ''
    document.body.className = ''
    for (const key of Object.keys(testPhrases)) {
      if (savedPhrases[key] === undefined) delete phrases[key]
      else phrases[key] = savedPhrases[key]
    }
  })

  it('shows the sentence as plain text and a small button after it', function () {
    assert.equal(rc.nudgeDistance(false, true, {}), false)

    const nudger = document.getElementById('calibration-nudger')
    const row = nudger.querySelector('#rc-buttons')
    assert.ok(row.classList.contains('rc-nudger-buttons'))

    const nudgerButtons = nudger.querySelectorAll('button')
    assert.equal(nudgerButtons.length, 1, 'only one thing to click')
    const button = nudgerButtons[0]
    assert.ok(button.classList.contains('rc-nudger-recalibrate-button'))
    assert.equal(button.textContent, '⚠️ Recalibrate Distance')

    const note = row.querySelector('.rc-nudger-recalibrate-note')
    assert.ok(note, 'the sentence is shown')
    assert.notEqual(note.tagName, 'BUTTON')
    assert.equal(
      note.closest('button'),
      null,
      'the sentence is not in a button',
    )
    assert.equal(note.innerHTML, testPhrases.RC_distanceTrackingRedo.en)
    assert.equal(note.nextElementSibling, button, 'the button follows it')
    assert.equal(button.getAttribute('aria-describedby'), note.id)
  })

  it('only the button restarts distance tracking', function () {
    let restarts = 0
    rc._restartViewingDistanceTracking = async () => {
      restarts++
    }
    rc.nudgeDistance(false, true, {})

    const click = el =>
      el.dispatchEvent(
        new window.MouseEvent('click', { bubbles: true, cancelable: true }),
      )
    click(document.querySelector('.rc-nudger-recalibrate-note'))
    assert.equal(restarts, 0, 'clicking the sentence does nothing')
    click(document.querySelector('.rc-nudger-recalibrate-button'))
    assert.equal(restarts, 1)
  })

  it('falls back to the English label when the phrase is missing', function () {
    delete phrases.RC_RecalibrateDistance
    rc.nudgeDistance(false, true, {})
    assert.equal(
      document.querySelector('.rc-nudger-recalibrate-button').textContent,
      '⚠️ Recalibrate Distance',
    )
  })

  it('shows neither when recalibration is not allowed', function () {
    rc.nudgeDistance(false, false, {})
    const nudger = document.getElementById('calibration-nudger')
    assert.ok(nudger, 'the nudger is up')
    assert.equal(nudger.querySelector('button'), null)
    assert.equal(nudger.querySelector('.rc-nudger-recalibrate-note'), null)
  })

  it('keeps the cancel button next to the recalibrate row', function () {
    rc.nudgeDistance(true, true, {})
    const row = document.querySelector('#calibration-nudger #rc-buttons')
    assert.deepEqual(
      [...row.children].map(el => el.className),
      [
        'rc-button rc-cancel-button',
        'rc-nudger-recalibrate-note',
        'rc-button rc-custom-button rc-nudger-recalibrate-button',
      ],
    )
  })

  // CSS, which mocha cannot render: pin that the button is small, has a dim
  // gray fill and no outline, and that the sentence has no outline either.
  describe('styles', function () {
    const scss = require('node:fs').readFileSync(
      require('node:path').join(__dirname, '../src/css/distance.scss'),
      'utf8',
    )

    it('the button has a dim gray fill, no outline, and is small', function () {
      const m =
        /#calibration-nudger \.rc-button\.rc-nudger-recalibrate-button\s*\{[^}]*/.exec(
          scss,
        )
      assert.ok(m, 'button rule found')
      assert.match(
        m[0],
        /background:\s*rgba\(128, 128, 128, 0\.\d+\)\s*!important/,
      )
      assert.match(
        m[0],
        /background:\s*color-mix\(in srgb, currentColor \d+%, transparent\)\s*!important/,
      )
      assert.match(m[0], /border:\s*none\s*!important/)
      const size = /font-size:\s*([\d.]+)rem\s*!important/.exec(m[0])
      assert.ok(size && Number(size[1]) < 1, 'smaller than the other buttons')
    })

    it('the sentence has no outline and no fill', function () {
      const m = /\.rc-nudger-recalibrate-note\s*\{[^}]*/.exec(scss)
      assert.ok(m, 'note rule found')
      assert.doesNotMatch(m[0], /border|outline|background/)
    })
  })
})
