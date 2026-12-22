import { nudgerAllowsInput } from '../cameraRecoveryInteraction'
import RemoteCalibrator from '../core'
import { bindKeys, unbindKeys } from '../components/keyBinder'
import { phrases } from '../i18n/schema'
import { addButtons } from '../components/buttons'
import { colorRGBAToCSS } from '../components/colorRGBA'
import { safeExecuteFunc, sleep } from '../components/utils'
import { processInlineFormatting } from './markdownInstructionParser'

/**
 * Recalibrate viewing distance mid-experiment, from the nudger's
 * recalibrate button. Invokes the host app's lifecycle hooks (passed in
 * the trackDistance options) around the re-track: onRecalibrateStart
 * before teardown (the host gates its trial), onRecalibrateEnd once the
 * new session produces its first live tracking frame (the host resumes
 * and regenerates stimuli at the fresh distance).
 *
 * The re-track calibrates at the CURRENT desired distance — the host's
 * per-block setDistanceDesired may have moved it since the original
 * trackDistance options were captured.
 */
RemoteCalibrator.prototype._restartViewingDistanceTracking = async function (
  trackingConfig,
) {
  const options = trackingConfig?.options ?? {}

  const lifecycle = this._interactionLifecycle
  const interaction = lifecycle?.beginScope('recalibration')
  this._recalibrationInteraction = interaction
  try {
    safeExecuteFunc(options.onRecalibrateStart)

    // preserveVideo: the re-track starts immediately after — the camera
    // stream must survive the teardown.
    this.endDistance(false, true, true)
    this._addBackground()
    await sleep(2000)

    const restartOptions = { ...options }
    const currentDesired = this._distanceTrackNudging?.distanceDesired
    if (Number.isFinite(currentDesired))
      restartOptions.desiredDistanceCm = currentDesired

    // Likewise the nudger colors: the setters may have changed them since
    // the original options were captured. With the options undefined the
    // re-track leaves the current colors alone.
    restartOptions.nudgerBackgroundColorRGBA = undefined
    restartOptions.nudgerTextColorRGBA = undefined

    // callbackTrack fires on every live tracking frame; the end hook must
    // fire exactly once, on the first frame of the new session.
    let endHookFired = false
    const callbackTrack = trackingConfig?.callbackTrack
    const wrappedCallbackTrack = data => {
      if (!endHookFired) {
        endHookFired = true
        lifecycle?.endScope(interaction, 'completed')
        if (this._recalibrationInteraction === interaction)
          this._recalibrationInteraction = null
        safeExecuteFunc(options.onRecalibrateEnd)
      }
      if (callbackTrack) safeExecuteFunc(callbackTrack, data)
    }

    await this.trackDistance(
      restartOptions,
      trackingConfig?.callbackStatic,
      wrappedCallbackTrack,
    )
  } catch (error) {
    lifecycle?.endScope(interaction, 'failed')
    if (this._recalibrationInteraction === interaction)
      this._recalibrationInteraction = null
    throw error
  }
}

// ── Input-blocking infrastructure for the nudger ──
// When the nudger is visible we intercept ALL user-input events during the
// capture phase so nothing reaches the page underneath (including EasyEyes'
// keypad handler or any other document-level listener).
const _blockedEvents = [
  'keydown',
  'keyup',
  'keypress',
  'mousedown',
  'mouseup',
  'click',
  'dblclick',
  'contextmenu',
  'touchstart',
  'touchend',
  'touchmove',
  'pointerdown',
  'pointerup',
  'pointermove',
  'wheel',
  'input',
  'focus',
  'blur',
]

let _inputBlockers = []

function _blockAllInput(RC) {
  if (_inputBlockers.length > 0) return // already blocking

  _blockedEvents.forEach(eventName => {
    const handler = e => {
      // Recovery temporarily owns interaction above this nudger.
      if (nudgerAllowsInput(RC, e.target)) return
      e.stopPropagation()
      e.stopImmediatePropagation()
      e.preventDefault()
    }
    // Capture phase = fires before any bubble-phase listener on the page
    document.addEventListener(eventName, handler, true)
    _inputBlockers.push({ eventName, handler })
  })
}

function _unblockAllInput() {
  _inputBlockers.forEach(({ eventName, handler }) => {
    document.removeEventListener(eventName, handler, true)
  })
  _inputBlockers = []
}

RemoteCalibrator.prototype.nudgeDistance = function (
  cancelable, // = false
  allowRecalibrate, // = true
  trackingConfig,
) {
  ////
  if (!this.checkInitialized()) return
  ////
  // const { distanceDesired, distanceAllowedRatio } = this._distanceTrackNudging.

  if (!this._distanceTrackNudging.distanceDesired) return

  // Yaw has priority: if the head-rotation nudger is currently showing, do
  // NOT start (or try to update) a distance nudger on top of it. Tear down
  // any stale distance-nudger state so we cleanly start fresh once the
  // yaw nudger clears.
  if (this._distanceTrackNudging.headRotationCorrecting !== null) {
    if (this._distanceTrackNudging.distanceCorrecting !== null) {
      clearInterval(this._distanceTrackNudging.distanceCorrecting)
      this._distanceTrackNudging.distanceCorrecting = null
    }
    return false
  }

  if (
    this.viewingDistanceCm &&
    this.viewingDistanceCm.method === this._CONST.VIEW_METHOD.F
  ) {
    if (
      this._nudger &&
      !this._nudger.nudgerPaused &&
      !withinRange(
        this.viewingDistanceCm.value,
        this._distanceTrackNudging.distanceDesired,
        this._distanceTrackNudging.distanceAllowedRatio,
      )
    ) {
      // ! Out of range
      const breakFunction = () => {
        // In range, remove the nudger, not break/end the whole system
        this._removeNudger()
        clearInterval(this._distanceTrackNudging.distanceCorrecting)
        this._distanceTrackNudging.distanceCorrecting = null

        unbindKeys(bindKeysFunction)
      }

      const restartViewingDistanceTracking = async () => {
        this._restartViewingDistanceTracking(trackingConfig)
      }

      // Bind keys
      const bindKeysFunction = bindKeys(
        cancelable
          ? {
              Escape: this.endNudger,
            }
          : {},
      )

      if (
        this._distanceTrackNudging.distanceCorrecting === null &&
        this._distanceTrackNudging.distanceCorrectEnabled
      ) {
        // ! Start
        const [moveElement, guideNumNow, guideNumDesired, canUseKeypad] =
          startCorrecting(this)

        let buttonConfig = cancelable
          ? {
              cancel: () => {
                this.endNudger()
              },
            }
          : {}

        if (allowRecalibrate) {
          buttonConfig = {
            ...buttonConfig,
            custom: {
              callback: restartViewingDistanceTracking,
              content: getRecalibrateButtonLabel(this.L),
            },
          }
        }

        if (cancelable || allowRecalibrate) {
          const [buttons, , , recalibrateButton] = addButtons(
            this.L,
            this.nudger,
            buttonConfig,
            this.params.showCancelButton,
          )
          if (recalibrateButton)
            addRecalibrateNote(this.L, buttons, recalibrateButton)
        }

        const _update = () => {
          // Defensive: another nudger (e.g. the yaw nudger) may have
          // replaced #calibration-nudger's contents since this interval
          // was created. Bail out silently rather than crashing.
          if (!moveElement || !guideNumNow || !guideNumDesired || !canUseKeypad)
            return

          moveElement.innerHTML = getMoveInner(
            this,
            this.viewingDistanceCm.value,
            this._distanceTrackNudging.distanceDesired,
          )

          guideNumNow.innerHTML = !this.viewingDistanceAllowedPreciseBool
            ? Math.round(this.viewingDistanceCm.value)
            : this.viewingDistanceCm.value.toFixed(1)

          guideNumDesired.innerHTML = Math.round(
            this._distanceTrackNudging.distanceDesired,
          )

          if (
            this._distanceTrackNudging.needKeypadBeyondCm &&
            this._distanceTrackNudging.distanceDesired >
              this._distanceTrackNudging.needKeypadBeyondCm
          ) {
            canUseKeypad.innerHTML = ` ${processInlineFormatting(
              phrases.RC_canUsePhoneKeypad[this.L],
            )}`
          } else {
            canUseKeypad.innerHTML = ''
          }
        }
        _update()

        this._distanceTrackNudging.distanceCorrecting = setInterval(() => {
          _update()

          // Check again
          if (
            withinRange(
              this.viewingDistanceCm.value,
              this._distanceTrackNudging.distanceDesired,
              this._distanceTrackNudging.distanceAllowedRatio,
            )
          ) {
            breakFunction()
            unbindKeys(bindKeysFunction)
          }
        }, 200)
      } else if (
        this._distanceTrackNudging.distanceCorrecting &&
        !this._distanceTrackNudging.distanceCorrectEnabled
      ) {
        breakFunction()
      }
      return false
    }

    // ! In range
    return true
  }
  console.error(
    'You need to start tracking viewing distance before checking it.',
  )

  return false
}

const withinRange = (value, target, toleranceRatio) => {
  if (!validateAllowedRatio(toleranceRatio)) return false
  const b1 = target * toleranceRatio
  const b2 = target / toleranceRatio
  return value <= Math.max(b1, b2) && value >= Math.min(b1, b2)
}

const startCorrecting = RC => {
  RC._addNudger(`<div id="rc-distance-correct">
  <p id="rc-distance-correct-instruction"></p>
  <p id="rc-distance-correct-guide">${phrases.RC_distanceTrackingGuide[RC.L]
    .replace(
      '[[N11]]',
      `<span class="rc-distance-num rc-distance-now" id="rc-distance-now"></span>`,
    )
    .replace(
      '[[N22]]',
      `<span class="rc-distance-num rc-distance-desired" id="rc-distance-desired"></span>`,
    )}<span class="rc-distance-desired" id="rc-can-use-keypad"></span></p>
</div>
  `)

  return [
    document.querySelector('#rc-distance-correct-instruction'),
    document.querySelector('#rc-distance-now'),
    document.querySelector('#rc-distance-desired'),
    document.querySelector('#rc-can-use-keypad'),
  ]
}

// Label of the nudger's small recalibrate button. Hosts that pin phrases
// from before RC_RecalibrateDistance existed get the English label.
const getRecalibrateButtonLabel = L =>
  phrases.RC_RecalibrateDistance?.[L] || '⚠️ Recalibrate Distance'

// Recalibrating mid-session is a last resort: it redoes the current block but
// cannot fix earlier ones, and leaves the session with two distance
// calibrations. So the explanation (RC_distanceTrackingRedo) is plain text,
// not a button, and the only thing to click is the small, dim button after it.
const addRecalibrateNote = (L, buttons, recalibrateButton) => {
  buttons.classList.add('rc-nudger-buttons')
  recalibrateButton.classList.add('rc-nudger-recalibrate-button')

  const text = phrases.RC_distanceTrackingRedo?.[L]
  if (!text) return null

  const note = document.createElement('span')
  note.className = 'rc-nudger-recalibrate-note'
  note.id = 'rc-nudger-recalibrate-note'
  note.innerHTML = text
  recalibrateButton.setAttribute('aria-describedby', note.id)
  buttons.insertBefore(note, recalibrateButton)
  return note
}

const getMoveInner = (RC, value, target) => {
  if (value >= target) return phrases.RC_distanceTrackingMoveCloser[RC.L]
  return phrases.RC_distanceTrackingMoveFarther[RC.L]
}

const validateAllowedRatio = ratio => {
  if (Number.isNaN(ratio)) return false
  return ratio > 0 && ratio !== 1
}

RemoteCalibrator.prototype.setDistanceDesired = function (
  d,
  allowedRatio = null,
  needKeypadBeyondCm = null,
) {
  this._distanceTrackNudging.distanceDesired = d
  if (needKeypadBeyondCm)
    this._distanceTrackNudging.needKeypadBeyondCm = needKeypadBeyondCm
  if (allowedRatio && validateAllowedRatio(allowedRatio))
    this._distanceTrackNudging.distanceAllowedRatio = allowedRatio
  return d
}

/* -------------------------------------------------------------------------- */
/* Nudger colors                                                               */
/* -------------------------------------------------------------------------- */

// Paint the nudger with the colors from setNudgerBackgroundColorRGBA and
// setNudgerTextColorRGBA. Without a custom color the background falls back
// to params.backgroundColor and the text keeps the page's own color.
const applyNudgerColors = RC => {
  const b = RC.nudger
  if (!b) return

  const { background = null, text = null } = RC._nudgerColors ?? {}
  b.style.background = background ?? RC.params.backgroundColor
  b.style.color = text ?? ''
  // The class makes the message inherit the color, see distance.scss.
  b.classList.toggle('rc-nudger-custom-text', text !== null)
}

const setNudgerColor = (RC, key, value) => {
  if (value === null || value === undefined || value === '') {
    RC._nudgerColors[key] = null
  } else {
    const color = colorRGBAToCSS(value)
    if (color === null)
      console.warn(`[RC] Ignoring invalid nudger ${key} color:`, value)
    else RC._nudgerColors[key] = color
  }

  applyNudgerColors(RC)
  return RC._nudgerColors[key]
}

/**
 * Set the background color of the distance and head-rotation nudger. Takes
 * effect immediately if the nudger is showing, and stays for later nudges.
 *
 * `trackDistance()` calls this with `options.nudgerBackgroundColorRGBA` when
 * that option is passed.
 *
 * @param {string | number[] | null} value EasyEyes RGBA, each channel from
 *   0 to 1 ('0.94,0.94,0.94,1' or [0.94, 0.94, 0.94, 1]), or any CSS color
 *   string ('rgba(240, 240, 240, 1)'). null, undefined or '' restores the
 *   default, `params.backgroundColor`. An invalid value is ignored.
 * @returns {string | null} The CSS color now in effect, null for the default.
 */
RemoteCalibrator.prototype.setNudgerBackgroundColorRGBA = function (value) {
  return setNudgerColor(this, 'background', value)
}

/**
 * Set the text color of the distance and head-rotation nudger. Same value
 * forms and timing as `setNudgerBackgroundColorRGBA`. The default leaves the
 * text in the page's own color. The nudger's buttons have no fill, and draw
 * their label and outline in this color (distance.scss).
 *
 * `trackDistance()` calls this with `options.nudgerTextColorRGBA` when that
 * option is passed.
 *
 * @param {string | number[] | null} value
 * @returns {string | null} The CSS color now in effect, null for the default.
 */
RemoteCalibrator.prototype.setNudgerTextColorRGBA = function (value) {
  return setNudgerColor(this, 'text', value)
}

/* -------------------------------------------------------------------------- */
/* Head rotation (yaw) nudging                                                 */
/* -------------------------------------------------------------------------- */

const withinAllowedYaw = (yawDeg, allowedDeg) => {
  if (!Number.isFinite(yawDeg) || !Number.isFinite(allowedDeg)) return true
  return Math.abs(yawDeg) <= allowedDeg
}

// Reuse the #rc-distance-correct markup so the head-rotation nudger has the
// exact same layout and typography as the distance nudger: big title on top
// and a localized guide sentence with two huge monospace numbers ([[N1]] =
// current yaw, [[N2]] = allowed yaw).
const startHeadRotationCorrecting = RC => {
  const template =
    (phrases.RC_distanceTrackingRotationGuide &&
      phrases.RC_distanceTrackingRotationGuide[RC.L]) ||
    'Eye tracking works best when you face the screen. Your head is turned [[N1]]° [[DDD]] from straight ahead and must be within [[N2]]°. The study will resume once you are facing the screen again.'

  const guideHTML = template
    .replace(
      '[[N1]]',
      `<span class="rc-distance-num rc-distance-now" id="rc-head-rotation-now"></span>`,
    )
    .replace(
      '[[N2]]',
      `<span class="rc-distance-num rc-distance-desired" id="rc-head-rotation-allowed"></span>`,
    )
    .replace(
      '[[DDD]]',
      `<span class="rc-head-rotation-side" id="rc-head-rotation-side"></span>`,
    )

  RC._addNudger(`<div id="rc-distance-correct">
  <p id="rc-distance-correct-instruction"></p>
  <p id="rc-distance-correct-guide">${guideHTML}</p>
</div>
  `)

  return {
    instructionEl: document.querySelector('#rc-distance-correct-instruction'),
    nowEl: document.querySelector('#rc-head-rotation-now'),
    allowedEl: document.querySelector('#rc-head-rotation-allowed'),
    sideEl: document.querySelector('#rc-head-rotation-side'),
  }
}

const getYawSideLabel = (RC, yawDeg) => {
  const sideKey = yawDeg >= 0 ? 'RC_right' : 'RC_left'
  return (
    (phrases[sideKey] && phrases[sideKey][RC.L]) ||
    (yawDeg >= 0 ? 'right' : 'left')
  )
}

RemoteCalibrator.prototype.nudgeHeadRotation = function (
  cancelable,
  trackingConfig,
) {
  if (!this.checkInitialized()) return
  const state = this._distanceTrackNudging
  if (!state.headRotationCorrectingEnabled) return true

  const allowedDeg = Number.isFinite(state.headRotationAllowedDeg)
    ? state.headRotationAllowedDeg
    : 180
  if (allowedDeg >= 180) return true

  const yawDeg = Number.isFinite(state.headYawDeg) ? state.headYawDeg : 0

  // Yaw has priority over the distance nudger: if the head is rotated too
  // far, always show the "face the screen" overlay — even if a distance
  // nudger is currently visible. In that case we tear the distance nudger
  // down first so this function can own the #calibration-nudger DOM.
  if (withinAllowedYaw(yawDeg, allowedDeg) || this._nudger?.nudgerPaused) {
    return true
  }

  // Nudger already running – nothing more to do; the setInterval keeps the
  // text in sync and tears it down once the head is back within range.
  if (state.headRotationCorrecting !== null) return false

  // If a distance nudger is currently up, dismiss it so we can show yaw.
  if (state.distanceCorrecting !== null) {
    clearInterval(state.distanceCorrecting)
    state.distanceCorrecting = null
  }
  if (this.nudger) {
    // Remove any existing nudger DOM so _addNudger creates fresh yaw markup.
    this._removeNudger()
  }

  // ! Start a new head-rotation nudger. _addNudger (called inside
  // startHeadRotationCorrecting) installs the global capture-phase input
  // blocker, so we don't need our own key blocker here.
  let bindKeysFunction = null

  const breakFunction = () => {
    this._removeNudger()
    if (state.headRotationCorrecting) {
      clearInterval(state.headRotationCorrecting)
      state.headRotationCorrecting = null
    }
    if (bindKeysFunction) unbindKeys(bindKeysFunction)
    state.headRotationCleanup = null
  }

  bindKeysFunction = bindKeys(cancelable ? { Escape: this.endNudger } : {})

  // Expose a cleanup hook so endNudger (and endDistance) can release the
  // key binding even if the nudger is torn down from outside.
  state.headRotationCleanup = () => {
    if (bindKeysFunction) unbindKeys(bindKeysFunction)
  }

  const { instructionEl, nowEl, allowedEl, sideEl } =
    startHeadRotationCorrecting(this)

  if (cancelable) {
    addButtons(
      this.L,
      this.nudger,
      {
        cancel: () => {
          this.endNudger()
        },
      },
      this.params.showCancelButton,
    )
  }

  const _update = () => {
    // Defensive: if the nudger DOM was swapped out (e.g. because another
    // nudger took over), bail silently rather than crashing on innerHTML.
    if (!instructionEl || !nowEl || !allowedEl || !sideEl) return

    const currentYaw = Number.isFinite(state.headYawDeg) ? state.headYawDeg : 0
    instructionEl.innerHTML = processInlineFormatting(
      (phrases.RC_distanceTrackingFaceScreen &&
        phrases.RC_distanceTrackingFaceScreen[this.L]) ||
        'Face the screen',
    )
    nowEl.innerHTML = String(Math.round(Math.abs(currentYaw)))
    allowedEl.innerHTML = String(Math.round(allowedDeg))
    sideEl.innerHTML = getYawSideLabel(this, currentYaw)
  }
  _update()

  state.headRotationCorrecting = setInterval(() => {
    _update()

    if (withinAllowedYaw(state.headYawDeg, allowedDeg)) {
      breakFunction()
    }
  }, 200)

  return false
}

RemoteCalibrator.prototype._addNudger = function (inner) {
  if (this.nudger !== null) return

  let b = document.getElementById('calibration-nudger')
  if (!b) {
    b = document.createElement('div')
    b.id = 'calibration-nudger'
    b.className = `calibration-nudger rc-lang-${this.LD.toLowerCase()}`

    document.body.classList.add('lock-view')
    document.body.appendChild(b)
  }

  if (inner) b.innerHTML = inner
  this._nudger.element = b
  applyNudgerColors(this)

  _blockAllInput(this)

  return this.nudger
}

RemoteCalibrator.prototype._removeNudger = function () {
  _unblockAllInput()

  const b = document.getElementById('calibration-nudger')
  if (b) {
    document.body.classList.remove('lock-view')
    document.body.removeChild(b)

    this._nudger = {
      element: null,
      nudgerPaused: false,
    }
    // There is a nudger and remove successfully
    return true
  }
  // Cannot find the nudger — the element was already gone from the DOM.
  // Reset the bookkeeping anyway: a stale _nudger.element would make
  // resumeNudger() re-install the input blockers with nothing visible.
  this._nudger = {
    element: null,
    nudgerPaused: false,
  }
  return false
}

RemoteCalibrator.prototype.pauseNudger = function () {
  this._nudger.nudgerPaused = true
  document.body.classList.add('hide-nudger')
  _unblockAllInput()
}

RemoteCalibrator.prototype.resumeNudger = function () {
  this._nudger.nudgerPaused = false
  document.body.classList.remove('hide-nudger')
  // Only block input while the nudger is actually on the page. A stale
  // element reference (Swal collisions, teardown) must not become an
  // invisible block where hover works but every click and key is dead.
  if (this.nudger) {
    if (this.nudger.isConnected) {
      _blockAllInput(this)
    } else {
      this._nudger.element = null // self-heal the stale reference
    }
  }
}

RemoteCalibrator.prototype.endNudger = function () {
  const state = this._distanceTrackNudging
  // End if either the distance nudger or the head-rotation nudger is active.
  if (!state.distanceCorrectEnabled && !state.headRotationCorrectingEnabled)
    return false

  this._removeNudger()
  // NOT back to init state
  state.distanceCorrectEnabled = false
  // Back to init state
  if (state.distanceCorrecting) clearInterval(state.distanceCorrecting)
  state.distanceCorrecting = null
  state.distanceDesired = null
  this._distanceAllowedRatio = null

  // Tear down the head-rotation nudger too.
  if (state.headRotationCorrecting) {
    clearInterval(state.headRotationCorrecting)
    state.headRotationCorrecting = null
  }
  if (typeof state.headRotationCleanup === 'function') {
    state.headRotationCleanup()
    state.headRotationCleanup = null
  }
  state.headRotationCorrectingEnabled = false

  return true
}
