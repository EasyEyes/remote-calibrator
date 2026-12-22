<p align="center">
  <img src="./homepage/media/easyeyes-orange-holo.svg" width="150" />
</p>

# EasyEyes<br /> Remote Calibrator

[![npm version](https://img.shields.io/npm/v/remote-calibrator.svg?style=flat-square)](https://npmjs.org/package/remote-calibrator)
[![GitHub license](https://img.shields.io/github/license/EasyEyes/remote-calibrator?style=flat-square)](https://github.com/EasyEyes/remote-calibrator/blob/main/LICENSE)
[![jsDelivr](https://data.jsdelivr.com/v1/package/npm/remote-calibrator/badge)](https://www.jsdelivr.com/package/npm/remote-calibrator)

Welcome to Remote Calibrator! This package contains several useful tools to calibrate and track for the remote psychophysics experiments, e.g., crowd-sourced through Amazon Mechanical Turk.

## Demo

Please visit https://calibrator.app for the demo. More information can be found at https://easyeyes.app/remote-calibrator/.

## Cite Us

If you use it, please cite us.

> Jiang, P., Burchell, A., & Pelli, D. G. (2021, December). EasyEyes aids online testing by emulating a wireless keyboard and tracking viewing distance. In _PERCEPTION_ (Vol. 50, No. 1\_ SUPPL, pp. 7-7). 1 OLIVERS YARD, 55 CITY ROAD, LONDON EC1Y 1SP, ENGLAND: SAGE PUBLICATIONS LTD.

```bibtex
@inproceedings{jiang2021easyeyes,
  title={EasyEyes aids online testing by emulating a wireless keyboard and tracking viewing distance},
  author={Jiang, Peiling and Burchell, Augustin and Pelli, Denis G},
  booktitle={PERCEPTION},
  volume={50},
  number={1\_ SUPPL},
  pages={7--7},
  year={2021},
  organization={SAGE PUBLICATIONS LTD 1 OLIVERS YARD, 55 CITY ROAD, LONDON EC1Y 1SP, ENGLAND}
}
```

## Getting Started

To use Remote Calibrator, you can add the following line into the `<head>` of your HTML file.

```html
<script src="https://cdn.jsdelivr.net/npm/remote-calibrator@latest"></script>
```

Or use package management tools, e.g., [NPM](https://www.npmjs.com/package/remote-calibrator).

```shell
npm i remote-calibrator
```

And import the package to your project

```js
import RemoteCalibrator from 'remote-calibrator'
```

Either way, you will then be able to use functions listed below under `RemoteCalibrator`. For example,

```js
RemoteCalibrator.init({ id: 'session_022' })
RemoteCalibrator.measureDistance({}, data => {
  console.log(`The viewing distance is ${data.value}cm.`)
})
```

## Offline Usage

To use Remote Calibrator offline, download and unzip [`models.zip`](./models.zip) containing Face Mesh models. Place the extracted `models/` folder in **the same directory as your `index.html` file**. The package automatically loads the models from the local folder if the client is offline.

## Functions

| Task                                        | Functions                                                                                                                                                                                                                            |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [🎬 Initialize](#-initialize)               | [`init()`](#-initialize) (always required)                                                                                                                                                                                           |
| [🍱 Panel](#-panel)                         | [`async panel()`](#-panel) `removePanel()` `resetPanel()`                                                                                                                                                                            |
| [🖥️ Screen](#️-screen)                      | [Display Pixel Dimensions](#measure-display-pixels) [`screenSize()`](#measure-screen-size)                                                                                                                                           |
| [📏 Viewing Distance](#-viewing-distance)   | [`measureDistance()`](#-viewing-distance)                                                                                                                                                                                            |
| [📏 Distance Tracking](#-distance-tracking) | (viewing distance and [near point](#near-point)) [`trackDistance()`](#-distance-tracking) [`async getDistanceNow()`](#async-get-distance-now) [Nudger](#nudger) [Lifecycle](#lifecycle) [Others](#others)                            |
| [👀 Gaze](#-gaze)                           | [`trackGaze()`](#start-tracking) [`async getGazeNow()`](#async-get-gaze-now) [`calibrateGaze()`](#calibrate) <!--[`getGazeAccuracy()`](#get-accuracy-)--> [`nudgeGaze()`](#nudge-gaze) [Lifecycle](#lifecycle-1) [Others](#others-1) |
| [💻 Environment](#-environment)             | [System and Browser Environment](#-environment)                                                                                                                                                                                      |
| [💄 Customization](#-customization)         | `backgroundColor()` `videoOpacity()` `showCancelButton()`                                                                                                                                                                            |
| [📔 Other Functions](#-other-functions)     | `performance()` `checkInitialized()` `getFullscreen()` `newLanguage()`                                                                                                                                                               |
| [🎣 Getters](#-getters)                     | [Experiment](#experiment) [Performance](#performance) [Environment](#environment) [i18n](#i18n) [All Data](#all-data) [Others](#others-2)                                                                                            |

Arguments in square brackets are optional, e.g. `init([options, [callback]])` means both `options` configuration and the `callback` function are optional, but you have to put `options`, e.g., `{}`, if you want to call the callback function. The default values of `options` are listed in each section with explanation.

Please be advised that some of the package documentation here may be outdated, although this is not a frequent occurrence. We are currently in the process of developing a typed interface for the package, which will provide you with up-to-date information on the APIs as you use them.

### 🎬 Initialize

```js
.init([options, [callback]])
```

Initialize RemoteCalibrator. Must be called before any other functions and can only run once. Return `this`.

Pass `{ value, timestamp, date }` (equivalent to `RemoteCalibrator.id`) to callback.

```js
/* [options] Default value */
{
  /**
   * The id of the session, a string
   * Will be attached to all the data from calibration
   * A random one will be generated if no value is passed into the function
   */
  id: /* Randomized value */,
  /**
   * Set the language, e.g., 'en-US', 'zh-CN'
   * If set to 'AUTO' (default), the calibrator will try to follow the browser settings
   * A full list of supported languages can be found at
   * https://docs.google.com/spreadsheets/d/1UFfNikfLuo8bSromE34uWDuJrMPFiJG3VpoQKdCGkII/edit#gid=0
   */
  language: 'AUTO',
  /**
   * Enter full screen if set to true
   * Will be ignored if already in full screen mode
   */
  fullscreen: false,
}
```

The callback function will be called after the initialization. Like many other functions below, one argument **(an object)** will be passed into it then. Please see the example.

```js
function initializationFinished(data) {
  // data: { value, timestamp, date }
  console.log(`RemoteCalibrator was initialized at ${data.timestamp}.`)
}

let options = { id: 'session_022' }
RemoteCalibrator.init(options, initializationFinished)
```

If you do not want to change anything in default options, simply use an empty object like this:

```js
RemoteCalibrator.init({}, initializationFinished)
```

The `data` passed into the callback function is an [object](https://www.w3schools.com/js/js_objects.asp) with three fields: `date`, `timestamp` and `value` (the id). The `date` is a JavaScript `Date` object with all the information from the year to the millisecond, at the time when Remote Calibrator is initialized. You can find how to get these information [here](https://www.w3schools.com/jsref/jsref_obj_date.asp). The `timestamp` (as all the `timestamp` fields mentioned below) is the result of `performance.now()` called at the same time of the respective execution. Learn more about its difference compared to `Date` [here](https://developers.google.com/web/updates/2012/08/When-milliseconds-are-not-enough-performance-now).

While `date` is only provided here, the absolute time of the following calibration actions can be calculated based on the initialization date, initialization timestamp, and the calibration timestamp.

### 🍱 Panel

```js
/* async */ .panel(tasks, parentQuery, [options, [callback, [resolveOnFinish]]])
```

`.panel()` is a powerful tool to help you set up a graphical user interface for participants to go through step-by-step and calibrate or set up tracking. It is highly customizable: tasks, task order, title, description, and "Done" button can all be customized. It is appended to the parent HTML node as set by `parentQuery`, e.g., if the parent node has id `main-area`, put `#main-area` as the `parentQuery`. Can only run once. Return a JavaScript [`Promise`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises) that will resolve the `resolveOnFinish` once the "Done" button is pressed.

`tasks` is an array of tasks which can be a string or an object. Valid names are `screenSize`, `measureDistance`, `trackDistance`, `trackGaze`.

<!-- prettier-ignore -->
```js
[
  'screenSize',
  {
    name: 'trackGaze',
    options: { framerate: 60 }, // Same as setting the options for .trackGaze()
    callbackTrack: gotGaze, // Same as setting the callback for .trackGaze()
  },
  // Tracking viewing distance accepts two callbacks just like .trackDistance()
  {
    name: 'trackDistance',
    callbackStatic: gotBlindSpotResult,
    callbackTrack: gotTrackResult,
    color: '#3490de',
  },
]
```

You can customize the panel element with the following options.

```js
/* [options] Default value */
{
  headline: `Please press a button, to calibrate.`,
  description: ``,
  color: '#3490de', // Main color of the panel
  showNextButton: false, // If set to false, will execute the callback right after the last calibration task
  nextHeadline: `Thanks for calibrating. Hit the button to continue.`,
  nextDescription: ``,
  nextButton: `Done`,
  debug: false,
  i18n: true,
}
```

`callback` will be called when the next-step button is clicked, which is disabled until all the calibration steps are finished.

If you don't want to use the default panel and want to integrate the process into your experiment, you can also call each calibration function individually. Please see the instructions below.

You can also use `.removePanel()` to remove the panel element after the calibration is done, e.g., in the callback of `.panel()` function.

`.resetPanel([tasks, [parentQuery, [options, [callback, [resolveOnFinish]]]]])` helps you reset the panel to its initial state, i.e. none of the buttons were pressed. You may also pass in new tasks, options, etc., to refresh the element. However, this will not end the current trackings.

### 🖥️ Screen

#### Measure Display Pixels

Get the display width and height in pixels. You can use `.displayWidthPx` `.displayHeightPx` `.windowWidthPx` `.windowHeightPx` getters. For example, `RemoteCalibrator.windowWidthPx.value` will give you the inner width of the current browser window.

<!-- ----------------------------------------------------------------------- -->
<!--                           Measure Screen Size                           -->
<!-- ----------------------------------------------------------------------- -->

#### Measure Screen Size

```js
.screenSize([options, [callback]])
```

Get the screen width and height in centimeters. Like many other calibration functions, this function will pop an overlay interface for participants to use. The callback function will be called after the calibration process (the participant presses SPACE in this case).

Pass `{ value: { screenWidthCm, screenHeightCm, screenDiagonalCm, screenDiagonalIn, screenPpi, screenPhysicalPpi }, timestamp }` to callback. `screenPpi` relates to the pixel data used in JavaScript, and `screenPhysicalPpi` is the [actual PPI](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio) of some Retina displays.

```js
/* [options] Default value */
{
  // Enter fullscreen if set to true
  // Will be ignored if already in fullscreen mode
  fullscreen: false,
  // How many times the participant needs to calibrate
  repeatTesting: 1,
  // The length of decimal place of the returned value
  decimalPlace: 1,
  // Default virtual object used to measure screen size, can be `card`, `usba`, or `usbc`
  defaultObject: "card",
  // Headline on the calibration page (Support HTML)
  headline: "🖥️ Screen Size Calibration",
  // Description and instruction (Support HTML)
  description: "...",
  check: false, // Ask participants to use a ruler to measure against RC results
}
```

<!-- ----------------------------------------------------------------------- -->
<!--                            Viewing Distance                             -->
<!-- ----------------------------------------------------------------------- -->

### 📏 Viewing Distance

**Before measuring or tracking viewing distance, calibration of the screen size is required to get the accurate value.**

#### Measure

```js
.measureDistance([options, [callback]])
```

Pop an interface for participants to calibrate the viewing distance at the moment using Blind Spot Test.

Pass `{ value, timestamp, method, raw }` (equivalent to `RemoteCalibrator.viewingDistanceCm`) to callback.

```js
/* [options] Default value */
{
  fullscreen: false,
  // How many times each of the eye will be used to test
  // By default, right eye 2 times, then left eye 2 times
  repeatTesting: 1,
  sparkle: true, // Whether the moving dot flickers or not
  decimalPlace: 1,
  control: true, // Set to true to use arrow keys to control the position of the red dot
  headline: "📏 Measure Viewing Distance",
  description: "...",
  check: false,
  checkCallback: false,
  showCancelButton: true,
}
```

<!-- ----------------------------------------------------------------------- -->
<!--                            Distance Tracking                            -->
<!-- ----------------------------------------------------------------------- -->

### 📏 Distance Tracking

```js
.trackDistance([options, [callbackStatic, [callbackTrack]]])
```

Measure the viewing distance and then predict the real-time distance based on the change of the inter-pupillary distance, measured by [face landmarks](https://github.com/tensorflow/tfjs-models/tree/master/face-landmarks-detection). `callbackStatic` is called after getting the blind spot result and `callbackTrack` is called every time a new result from estimation is derived.

Pass `{ value: { viewingDistanceCm, nearPointCm: { x, y }, latencyMs }, timestamp, method }` to callback.

`method` can be either `"BlindSpot"` (for measures from blind spot tests) or `"FaceMesh"` (for later dynamic estimates).

```js
/* [options] Default value */
{
  fullscreen: false,
  repeatTesting: 1,
  sparkle: true,
  pipWidthPx: 208,
  showVideo: true,
  showFaceOverlay: false,
  decimalPlace: 1,
  framerate: 3, // Measurement per second
  showCancelButton: true,
  // Desired distance monitoring
  desiredDistanceCm: undefined, // e.g., 60 (which means the target distance is 60 cm)
  desiredDistanceTolerance: 1.2, // Tolerable distance would be within [target / 1.2, target * 1.2]
  desiredDistanceMonitor: false,
  desiredDistanceMonitorCancelable: false,
  desiredDistanceMonitorAllowRecalibrate: true,
  // Nudger colors, see "Nudger" below. undefined leaves the current color alone.
  nudgerBackgroundColorRGBA: undefined, // e.g., "0.94,0.94,0.94,1"
  nudgerTextColorRGBA: undefined, // e.g., "0,0,0,1"
  // Head rotation (yaw) correction & nudging
  calibrateDistanceCorrectForHeadRotation: 'none', // 'none' | 'useZ' — how to estimate head yaw to correct the apparent ipdOverWidth
  viewingDistanceAllowedHeadRotationDeg: 180, // When abs(yaw) exceeds this threshold, the nudger tells the participant to face the screen. Default 180 disables the rotation nudger.
  // Near point
  nearPoint: true,
  showNearPoint: false,
  // Initial measuring
  control: true,
  headline: "📏 Set up for Distance Tracking",
  description: "...",
  check: false,
  checkCallback: null,
  showCancelButton: true,
}
```

#### `async` Get Distance Now

```js
.getDistanceNow([callback])
```

You can pause active distance tracking, and use this function to get the latest distance at the moment when the user makes reactions. If no callback function is passed in, it will use the one from `.trackDistance()` as the default.

#### Near Point

The observer's near point is the orthogonal nearest viewing point in the screen, or the plane containing the screen. To track the near point, we assume that the webcam view is orthogonal to the display, and it is placed around 0.5cm above the top center of the screen (e.g., the built-in webcam of a MacBook). Our method is based on the Facemesh model and can give you an approximate estimation of the near point.

Setting `nearPoint` option to `true` (default) allows the system to track near point and pass the data into the `callbackTrack` function along with the distance data. The participant will also be instructed to measure and submit their interpupillary distance before the system can start predict the near point.

The value returned are the horizontal and vertical offsets, in centimeters, compared to **the center of the screen**. **Positive** values indicate that the near point is **above** and to the **right** of the center point.

#### Nudger

- (Beta) `.nudgeDistance(cancelable = false, allowRecalibrate = true, { options, callbackStatic, callbackTrack } = distanceTrackingConfig)` If `cancelable` is `true`, then participants can use ESC or click to cancel the nudger. `distanceTrackingConfig` is used to configure a new distance tracking that can be restarted within the nudger. We recommend to start nudger when starting distance tracking using its `desiredDistanceCm` and `desiredDistanceMonitor` options. If `allowRecalibrate` is `true`, the nudger shows the `RC_distanceTrackingRedo` sentence as plain text at the bottom, followed by a small, dim gray `RC_RecalibrateDistance` button that restarts distance tracking.
- (Beta) `.nudgeHeadRotation(cancelable = false, { options, callbackStatic, callbackTrack } = distanceTrackingConfig)` Runs automatically inside `trackDistance()` whenever `calibrateDistanceCorrectForHeadRotation` is not `'none'` and `viewingDistanceAllowedHeadRotationDeg < 180`. Displays the `RC_distanceTrackingFaceScreen` title and the `RC_distanceTrackingRotationGuide` message (with `[[N1]]` = `abs(yaw)`, `[[N2]]` = the allowed rotation, and `[[DDD]]` replaced by `RC_left` / `RC_right`) until the participant faces the screen again.
- `.setDistanceDesired(distanceDesired, [allowedRatio])`
- `.setNudgerBackgroundColorRGBA(color)` and `.setNudgerTextColorRGBA(color)` Set the background and text colors of the distance and head-rotation nudger. They take effect immediately if the nudger is showing and stay for later nudges. `color` is either an EasyEyes RGBA value with each channel from 0 to 1, as a string (`"0.94,0.94,0.94,1"`) or an array (`[0.94, 0.94, 0.94, 1]`), or any CSS color string (`"rgba(240, 240, 240, 1)"`, `"#eee"`). Pass `null` to restore the default: `params.backgroundColor` for the background, the page's own color for the text. An invalid value is ignored. Both return the CSS color now in effect, or `null` for the default. The nudger's buttons use the same two colors: the cancel button has no fill, with the label and the outline in the text color, and the small recalibrate button has no outline and a dim gray fill mixed from the two. The `nudgerBackgroundColorRGBA` and `nudgerTextColorRGBA` options of `.trackDistance()` set the same colors.
- `.pauseNudger()`
- `.resumeNudger()`
- `.endNudger()`

#### Lifecycle

- `.pauseDistance()`
- `.resumeDistance()`
- `.endDistance([endAll = false])`

#### Others

- `.showNearPoint([Boolean])`

<!-- ----------------------------------------------------------------------- -->
<!--                                  Gaze                                   -->
<!-- ----------------------------------------------------------------------- -->

### 👀 Gaze

#### Start Tracking

```js
.trackGaze([options, [callbackOnCalibrationEnd, [callbackTrack]]])
```

Use [WebGazer](https://github.com/peilingjiang-DEV/WebGazer). Pop an interface for participants to calibrate their gaze position on the screen (only when this function is called for the first time), then run in the background and continuously predict the current gaze position. Require access to the camera of the participant's computer. The callback function will be executed repeatedly **every time** there's a new prediction.

This function should only be called once, unless you want to change the callback functions for every prediction.

Pass `{ value: { x, y, latencyMs }, timestamp }` (equivalent to `RemoteCalibrator.gazePositionPx`) to `callbackTrack` function.

```js
/* [options] Default value */
{
  fullscreen: false,
  // Stop learning and improve the regression model after the calibration process
  greedyLearner: false,
  // Tracking (predicting) rate per second
  framerate: 60,
  // Draw the current gaze position on the screen (as a dot)
  showGazer: true,
  // Show the picture-in-picture video of the participant at the left bottom corner
  showVideo: true,
  // (Picture in picture) video width in pixels
  pipWidthPx: 208,
  // Show the face mesh
  showFaceOverlay: false,
  // How many times participant needs to click on each of the calibration dot
  calibrationCount: 1,
  // Min accuracy required in degree, set to 'none' to pass the accuracy check
  thresholdDeg: 10, 🚧
  decimalPlace: 1, // As the system itself has a high prediction error, it's not necessary to be too precise here
  headline: "👀 Set up for Gaze Tracking",
  description: "...",
}
```

#### `async` Get Gaze Now

```js
.getGazeNow([options, [callback]])
```

You can pause active gaze tracking after calibration, and use this function to get the latest gaze position at the moment when the user makes reactions, i.e. calling this function in a [event listener](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener). This can help reduce computing and get the gaze at the critical moment. If no callback function is passed in, it will use the one from `.trackGaze()` as the default.

Pass `{ value: { x, y }, timestamp }` (equivalent to `RemoteCalibrator.gazePositionPx`) to callback. Return the same thing.

```js
/* [options] Default value */
{
  wait: 0, // Instead of getting the gaze now, wait for certain milliseconds
  frames: 5, // Number of frame samplings used to estimate the current gaze
}
```

#### Calibrate

```js
.calibrateGaze([options, [callback]])
```

Pop an interface for participants to calibrate their gaze position on the screen. Participants need to click on the crosses moving around the screen. This function is automatically called in the `.trackGaze()` function when it's called for the first time, but you can always call this function directly as needed, e.g., when the gaze accuracy is low.

```js
/* [options] Default value */
{
  greedyLearner: false,
  // How many times participant needs to click on each of the calibration dot
  calibrationCount: 1,
  headline: "👀 Calibrate Gaze",
  description: "...",
}
```

<!-- #### Get Accuracy 🚧

```js
.getGazeAccuracy([callback])
``` -->

#### Nudge Gaze

```js
.nudgeGaze([options, [callback]])
```

Pop an interface for participant to nudge their gaze to the center of the screen. Participants need to click on the crosses at the screen center. Optionally, you can visualize the difference between the lastly estimated gaze and the screen center.

```js
/* [options] Default value */
{
  showOffset: true,
}
```

#### Lifecycle

- `.pauseGaze()`
- `.resumeGaze()`
- `.endGaze([endAll = false])`

<!-- ----------------------------------------------------------------------- -->
<!--                                 Others                                  -->
<!-- ----------------------------------------------------------------------- -->

#### Others

- `.gazeLearning([Boolean, [options]])` WebGazer uses a regression model to always learn and update the model based on the assumption that one would always look at the point where curser makes interaction. However, in a psychophysics experiment, participants may not always look at the place where they click or move the cursor. Thus, `greedyLearner` option is set to `false` by default so that the tracker stops learning after calibration period. But you may also turn it on (or off if needed) again with this function. You can also pass in options, to enable/disable only the click or move event listeners, e.g., `.gazeLearning(true, { click: true, move: false })` will turn on only the listener for the click event. However, it won't turn off for the move events if it's on.
- `.showGazer([Boolean])`
- `.showVideo([Boolean])`
- `.showFaceOverlay([Boolean])`

### 💻 Environment

Get the setup information of the experiment, including browser type, device model, operating system family and version, etc. See the Getters section for more details.

### 💄 Customization

- `.backgroundColor()` Set the color of the background. Default `#eeeeee`.
- `.videoOpacity()` Set the opacity of the video element (in `trackDistance` and `trackGaze`). Default `0.8`.
- `.showCancelButton()` Show the **Cancel** button or not in the following calibrations. Default `true`.

### 📔 Other Functions

- `/* async */ .performance([options, [callback]])` Execute a series of computation demanding tasks for the CPU and GPU, including filling randoms numbers into an array of length of 5000 (repeatedly for a second), generating random numbers (repeatedly for a second), computing for and rendering stressful 2D canvas graphics. Results are reported as `computeArrayFillMHz`, `computeRandomMHz`, `idealFps` (canvas FPS without any heavy tasks), and `stressFps` in the returned value. `options` includes `{ testComputation: true, testFrameCount: 180, testObjectCount: 10000, headline, description }`.
- `/* async */ .performanceCompute([callback])` Get `computeArrayFillMHz`, `computeRandomMHz` without pulling out any visual elements. Can be called quietly in the background.
- `.checkInitialized()` Check if the model is initialized. Return a boolean.
- `.getFullscreen()` Get fullscreen mode.
- `.newLanguage(lang = 'en-US')` Set a new language for the calibrator.

<!-- ----------------------------------------------------------------------- -->
<!--                                 Getters                                 -->
<!-- ----------------------------------------------------------------------- -->

### 🎣 Getters

Get the value directly.

Getters will get `null` if no data can be found, i.e. the corresponding function is never called. The values returned **by the getter** will be wrapped in an object with its corresponding timestamp. Thus, to get the value, add `.value`, e.g., `RemoteCalibrator.viewingDistanceCm.value` (and use `RemoteCalibrator.viewingDistanceCm.timestamp` to get the corresponding timestamp).

#### Experiment

- `.id` The id of the subject. The associated timestamp is the one created at initiation, i.e. when `init()` is called.
- `.displayWidthPx` `.displayHeightPx` `.windowWidthPx` `.windowHeightPx` The display (and window) width and height in pixels.
- `.screenWidthCm` `.screenHeightCm` `.screenDiagonalCm` `.screenDiagonalIn` `.screenPpi` `.screenPhysicalPpi` The physical screen size and monitor PPI in centimeters.
- `.viewingDistanceCm` The last measured viewing distance.
- `.nearPointCm` The last estimated near point.
- `.gazePositionPx` The last measured gaze position on the screen.
- `.isFullscreen` Whether the window is in fullscreen mode.

#### Performance

- `.computeArrayFillMHz` Number of array filling tasks (i.e. `Array(5000).fill(Math.floor(Math.random() * 10))`) the computer can finish in a second, in MHz.
- `.computeRandomMHz` Number of times the CPU can generate random numbers (i.e. `Math.random()`) in a second, in MHz.
- `.idealFps` The 2D canvas FPS when there's no tasks at all.
- `.stressFps` The 2D canvas FPS when computing for and rendering stressful 2D canvas graphics.

#### Environment

The associated timestamp of the following items is the one created at initiation, i.e. when `init()` is called.

- `.concurrency` The number of cores of CPU. If the browser doesn't support, the value will be `-1`.
- ~~`.bot` If the user agent is a bot or not, `null` will be returned if no bot detected, e.g., `Googlebot (Search bot) by Google Inc.`.~~ (Removed since 0.6.1.)
- `.browser` The browser type, e.g., `Safari`, `Chrome`.
- `.browserVersion` The browser version.
- `.deviceType` The type of device, e.g., `desktop`.
- `.isMobile` The type of device is mobile or not.
- `.model` The model type of the device, e.g., `iPad`.
- `.manufacturer` The device manufacturer.
- `.engine` The browser engine, e.g., `Webkit`.
- `.system` The device operating system, e.g., `OS X 11.2.1 64-bit`.
- `.systemFamily` The family name of the device OS, e.g., `OS X`.
- `.description` A tidy description of the current environment, e.g., `Chrome 89.0.4389.90 on OS X 11.2.1 64-bit`.
- `.fullDescription` The full description of the current environment.
- `.userLanguage` The language used in the browser, e.g., `en`.

#### i18n

- `.language` (e.g., `en-US`, `zh-CN`)
- `.languageNameEnglish` (e.g., `English`, `Chinese (Simplified)`)
- `.languageNameNative` (e.g., `简体中文`)
- `.languageDirection` (`LTR` or `RTL`)
- `.languagePhraseSource` (e.g., `Denis Pelli & Peiling Jiang 2021.10.10`)
- `.supportedLanguages` An array of all supported languages. Can be called before initialization.

#### All Data

Use the following keywords to retrieve the whole dataset.

- `.displayData`
- `.screenData`
- `.viewingDistanceData`
- `.nearPointData`
- `.PDData` (Inter-pupillary distance data)
- `.gazeData`
- `.fullscreenData`
- `.environmentData`
- `.languageData`

#### Others

- `.version` The RemoteCalibrator version. No associated timestamp.

<!-- ----------------------------------------------------------------------- -->
<!-- ----------------------------------------------------------------------- -->
<!-- ----------------------------------------------------------------------- -->

## Development

[![Netlify Status](https://api.netlify.com/api/v1/badges/d54b8740-aa4d-446b-8738-49161769a9a8/deploy-status)](https://app.netlify.com/sites/calibrator/deploys)

For building the library locally or development, please follow the steps below.

### Runtime Dependencies

As we compile Remote Calibrator as a standalone package for distribution, these dependencies are also listed as development dependency in the `package.json` configuration.

- animate.css
- leader-line-new
- platform
- react-fast-compare
- sweetalert2
- tinycolor2
- tone

### Download

```shell
git clone --recurse-submodules https://github.com/EasyEyes/remote-calibrator.git
```

It is very important to download the submodules with the main repository. If you have cloned the repo without submodules, run the following at the ROOT -

```shell
git submodule update --init --recursive
```

### Install

We use [bun](https://bun.sh/) to manage the dependencies for the project.

```shell
bun run setup
```

### Develop

```shell
bun start
```

This will start a local server hosting the example page with hot reload for you to develop. You may access it at `localhost:9000`.

### Build

```shell
bun run build
```

This command will give you a minimized build of the package output into the `lib` folder. You may use the file for production purposes.

### Bump to a New Version

- Document changes in CHANGELOG.md.
- Git commit changes.
- Run `npm version v[new.version.number]` (ideally at `development` branch).
- Merge into `main` branch, push, and make a release in GitHub.

## References

1. Li, Q., Joo, S. J., Yeatman, J. D., & Reinecke, K. (2020). Controlling for participants’ viewing distance in large-scale, psychophysical online experiments using a virtual chinrest. Scientific reports, 10(1), 1-11.
2. Papoutsaki, A., Sangkloy, P., Laskey, J., Daskalova, N., Huang, J., & Hays, J. (2016). Webgazer: Scalable webcam eye tracking using user interactions. In Proceedings of the Twenty-Fifth International Joint Conference on Artificial Intelligence-IJCAI 2016.

As we were wrapping up our development of Remote Calibrator, we realized that Thomas Pronk also made a demonstrative project showing integrating WebGazer into PsychoJS. We would love to acknowledge his work here as well.

3. Pronk, T. (2020). Demo of Eye-Tracking via Webcam in PsychoJS (Version 2) [Computer software]. Retrieved from https://gitlab.pavlovia.org/tpronk/demo_eye_tracking2/.
