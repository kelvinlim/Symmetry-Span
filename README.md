# Working Memory Tests
Working memory experiment tasks designed on JavaScript


Four classic working memory (WM) tests are included in this directory. All have been designed on JavaScript using the jsPsych library (https://www.jspsych.org/). These WM tests have previously been used in lab experiments (data from experiments is included in directory). Paper resulting from these experiments can be found here: https://mindmodeling.org/cogsci2019/papers/0141/index.html.

Since these tasks are browser based, they can be conveniently used for online experiments (e.g., on MTurk). However, given that online experiments have less controlled environments, the reliability of WM measures might be affected.

1) **Digit span test.** This is a verbal-numeric WM storage task. Methods from this test resemble those descibed in Woods et al (2011; https://www.ncbi.nlm.nih.gov/pmc/articles/PMC2978794/). Participants are required to memorize a string of digits and recall them. A demonstration of the task can be viewed here: https://www.indiana.edu/~abcwest/mkl/WM_battery/digit_span_task.html.

2) **Operation span test.** This is a verbal-numeric WM processing task. Methods from this task resemble those described in Oswald et al (2014; https://link.springer.com/article/10.3758/s13428-014-0543-2). Participants are required to memorize a string of letters while simultaneously performing simple mathematical calculations. A demonstration of the task can be viewed here: https://www.indiana.edu/~abcwest/mkl/WM_battery/operation_span_task.html.

3) **Visual array test.** This is a visuo-spatial WM storage task. Methods from this test resemble those described in Cowan et al (2006; https://www.ncbi.nlm.nih.gov/pubmed/17489300). Participants have to quickly memorize colors of squares and detect changes. A demonstration of the task can be viewed here: https://www.indiana.edu/~abcwest/mkl/WM_battery/visual_array_task.html.

4) **Symmetry span test.** This is a visuo-spatial WM processing task. Methods from this task resemble those described in Oswald et al (2014; https://link.springer.com/article/10.3758/s13428-014-0543-2). Participants are required to memorize locations of colored squares on a grid while simultaneously performing simple symmetry judgement decisions. A demonstration of the task can be viewed here: https://www.indiana.edu/~abcwest/mkl/WM_battery/symmetry_span_task.html.


Each of these tasks can be customized to some extent (number of trials, set size in trials, trial duration etc). Easily customizable variables have been listed at the top of each code. Please download all folders in this directory for use of any of the tasks (i.e., 'jspsych-6.0.4' and 'img'). Results from the task can either be stored locally or on a server (through use of an included .php script). Please cite the paper (https://mindmodeling.org/cogsci2019/papers/0141/index.html) if using the tests or the data. If more information is needed, get in touch :)

APA Citation: [Luthra, M., & Todd, P. M. (2019). Role of working memory on strategy use in the probability learning task. In A. Goel, C. Seifert, & C. Freksa (Eds.), Proceedings of the 41st Annual Conference of the Cognitive Science Society (pp. 721–728). Montreal, QB: Cognitive Science Society.]

## Qualtrics delivery (Grid Trails and spatial span)

Grid Trails A/B and the spatial span task run inside a Qualtrics question. The question JavaScript hides Next, loads one script bundle from GitHub Pages, runs jsPsych in an overlay, writes embedded data, and presses Next.

### Paste or update the question JavaScript

1. In Qualtrics, open the question and choose JavaScript (the editor runs with `this` set to the question).
2. Replace the whole script with the contents of one of these files from the `remove-symmetry` branch:
   - Grid Trails: `grid_trail_AB-qualtrics.js`
   - Spatial span: `symmetry_span-qualtrics.js`
3. In Survey Flow, create every embedded-data field listed below before anyone takes the survey. `setEmbeddedData` does not create fields. A missing field is dropped.
4. Publish the survey only after GitHub Pages is serving this branch (next section). Until the bundle URL loads, participants see the fallback below and can press Next.

Re-paste the question script only when `grid_trail_AB-qualtrics.js` or `symmetry_span-qualtrics.js` changes. Edits to plugins, `*_main.js`, or css go out by rebuilding and updating Pages. The question keeps loading `dist/grid-trails.bundle.js` or `dist/symmetry-span.bundle.js`.

The only host constant is `TASK_BASE_URL` at the top of each paste file. It is `https://kelvinlim.github.io/Symmetry-Span/`. Both task files read `window.TASK_BASE_URL` for instruction images.

After changing sources, regenerate the bundles and paste files:

```bash
node build.js
```

`build.js` only concatenates files. It does not minify.

### When loading fails

Next stays hidden only while the bundle is loading. If the script errors or does not finish within 20 seconds, the overlay is removed and the question shows:

> The task could not be loaded.
>
> (the timeout or network error)
>
> Check your connection, then refresh this page. If it still does not load, press Next to continue the survey.

Next is shown again. The participant is not left on a blank page. Qualtrics' own jQuery is used with `cache: true`. The loader does not fetch jQuery 1.11.1 or `jstat@latest`.

### GitHub Pages settings

Pages is not enabled on `kelvinlim/Symmetry-Span` until someone turns it on (this change does not touch repo settings). After this branch is merged:

1. GitHub → Settings → Pages.
2. Build and deployment: **Deploy from a branch**.
3. Branch: **`remove-symmetry`**. Folder: **`/ (root)`**.
4. Save. The site URL is `https://kelvinlim.github.io/Symmetry-Span/`. HTTPS is the default. No custom domain is required.
5. Wait until `https://kelvinlim.github.io/Symmetry-Span/dist/grid-trails.bundle.js` and `dist/symmetry-span.bundle.js` return JavaScript. The first deploy can take a minute. Before that, the survey shows the fallback.

`remove-symmetry` is the branch Qualtrics should serve, because it is the deployed task code and it contains `dist/`, `img/`, and `jspsych-6.0.4/`. Publishing `main` or `gh-pages` instead will 404 the bundle unless those branches are updated to the same files.

### Embedded data

`kelvinlim/lnpi_qualtrics` decoders read a JSON array:

- `decoders/TrailsAB.py` loads embedded field `TrailsAB` and keeps objects with `trial_type === "trails"`. It scores `time_elapsed` (milliseconds since the experiment started, not the within-trial `rt`) as `GridA_secs` / `GridB_secs`.
- `decoders/SpatialSpan.py` loads embedded field `SpatialSpan` and keeps objects with `trial_type === "spatial-span-recall"` and `set_size`. It scores `accuracy / set_size` as `SpatialSpan3_perc_accuracy`, `SpatialSpan4_perc_accuracy`, and `SpatialSpan5_perc_accuracy`. Practice recall trials are included when they are in the array, which is the same rule as the decoder.

The paste file writes those two JSON fields (compact, not pretty-printed) plus the same summaries, so a truncated blob is not the only copy of the score. Qualtrics' limit is treated as 20,000 UTF-8 bytes per field.

| Field | Contents |
| --- | --- |
| `TrailsAB` | JSON array of trails trials (`trial_type`, `trailsType`, `time_elapsed`, `rt`, `timeRT`, miss fields, …) |
| `SpatialSpan` | JSON array of `spatial-span-recall` trials (`set_size`, `accuracy`, `recall`, `stimuli`, `rt`, `timeRT`, …) |
| `data` | Same JSON as `SpatialSpan` when it fits in one field (the previous paste file's field name) |
| `rt`, `missBoxValue`, `missDistanceMean` | Trails summaries. `rt` and `missBoxValue` are JSON. `missDistanceMean` is the mean of every miss distance, as a number string |
| `GridA_secs`, `GridB_secs`, `GridA_secsinv`, `GridB_secsinv` | Same formulas as `TrailsAB.py` |
| `SpatialSpan3_perc_accuracy`, `SpatialSpan4_perc_accuracy`, `SpatialSpan5_perc_accuracy` | Same formulas as `SpatialSpan.py`. Empty string when that set size was not run |
| `TrailsAB_bytes`, `SpatialSpan_bytes` | UTF-8 size of the full trial JSON |
| `TrailsAB_overflow`, `SpatialSpan_overflow` | `"0"` when the JSON fits. `"1"` when it does not |
| `TrailsAB_note`, `SpatialSpan_note`, `*_parts`, `*_part1`… | Present only when overflow is `"1"`. The script does not cut the JSON quietly. The part fields split the full text into pieces under the limit. The primary field stays valid JSON for the decoder when a slim copy fits |
| `rt_semantics` | Clock note copied below |
| `task_save_error` | Set only if saving throws |

### Reaction-time clock

`rt`, `timeRT`, and `missTimeRT` are milliseconds from when the grid was shown to `pointerdown`, measured with `performance.now()`. They are not `Date.now()` at `click`.

The press is accepted on `pointerup`, and only if the finger stayed within 12 pixels. A scroll or a press that slides off does not score, and it does not add to the reaction time. The stored time is still the initial press, not the release. Buttons use `touch-action: none`, so a touch that starts on a cell or button is not a pan. The overlay itself can still scroll.

A second press within 400ms and 36 pixels of a control that has already been removed is ignored. That is the rest of a double-tap, and it must not hit the button that just appeared. Cells stay on the page, so moving to the next square still counts.

That changes the numbers relative to older sessions:

- On a phone that delayed `click` by about 300ms, old RTs included that wait. New RTs do not.
- On a desktop mouse, the stored time is the button press. It is shorter than a click RT by about the time the button was held. The trial waits for the release before advancing.
- `time_elapsed` is still jsPsych's milliseconds since experiment start (`Date`). Trails scores in `TrailsAB.py` use `time_elapsed`, which still includes the instruction pages and the fullscreen plugin's 1 second delay. The trial ends when the tap is accepted, so `time_elapsed` no longer includes the old click delay (typically well under a second, and about 300ms on the phones that had the delay). It does include the brief press duration.
- Each affected trial also stores `rt_event: "pointerdown"` and `rt_clock: "performance.now"`. Older rows do not have those keys.
- `set_size`, `accuracy`, `recall`, `stimuli`, `trailsType`, and `trial_type` are unchanged.

The extra `click` browsers fire after a touch is ignored, including the click that would otherwise hit the next screen. `touch-action: manipulation` on the overlay turns off double-tap zoom. Buttons are not `onclick` attributes on divs.

The fullscreen plugin still runs. iPhone has no Fullscreen API, so that trial remains a short pause rather than a real fullscreen change. A rejected `requestFullscreen()` no longer skips the rest of the task. The pause is kept because removing it would shift `time_elapsed` and therefore `GridA_secs` / `GridB_secs`.

### Mobile testing in this repo

```bash
npm install
npx playwright install webkit chromium
npm test
```

`npm test` checks the embedded-data helper, then runs Playwright against `test/mock-qualtrics.html`. That page stubs `Qualtrics.SurveyEngine` (`setEmbeddedData`) and the question methods `hideNextButton`, `showNextButton`, and `clickNextButton`. Device profiles are iPhone 13 (WebKit) and Pixel 5 (Chromium). The suite completes both trails, a one-trial spatial run (the page sets `window.__TASK_SHORT__`, which survey links must not set), checks that a click does not score, a press that slides away does not score, and a pointerdown plus pointerup does, and checks the load-failure fallback.

Screenshots from that run are the device captures named `trails-grid-*`, `spatial-recall-*`, and `load-fallback-*`.

Emulation is not a real in-app browser. Still worth doing on a phone: open the published Qualtrics link from iOS Messages, Gmail or Outlook on iOS, Android Chrome, and Samsung Internet. Confirm the grid appears, a tap highlights without a noticeable lag, and airplane mode shows the fallback with Next. Also confirm a new response still decodes with `TrailsAB.py` and `SpatialSpan.py`.
