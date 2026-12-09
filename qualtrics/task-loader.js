// Shared body of the Qualtrics question script. build.js prepends qthis,
// TASK_BASE_URL, TASK_BUNDLE, and TASK_KIND. Do not paste this file itself.
window.TASK_BASE_URL = TASK_BASE_URL;

var LOAD_TIMEOUT_MS = (typeof window.__TASK_LOAD_TIMEOUT_MS__ === "number")
  ? window.__TASK_LOAD_TIMEOUT_MS__
  : 20000;

function taskUrl(rel) {
  var base = TASK_BASE_URL;
  if (base.charAt(base.length - 1) !== "/") base += "/";
  return base + String(rel).replace(/^\//, "");
}

function ensureViewport() {
  var meta = document.querySelector('meta[name="viewport"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "viewport");
    document.head.appendChild(meta);
  }
  var content = meta.getAttribute("content") || "";
  if (content.indexOf("width=device-width") === -1) {
    meta.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover");
  } else if (content.indexOf("viewport-fit=cover") === -1) {
    meta.setAttribute("content", content + ", viewport-fit=cover");
  }
}

function injectCriticalCss() {
  if (document.getElementById("task-critical-css")) return;
  var style = document.createElement("style");
  style.id = "task-critical-css";
  style.textContent = [
    "#display_stage_background{position:fixed;inset:0;background:#fff;z-index:99998;}",
    "#display_stage{position:fixed;left:0;top:0;width:100%;height:100vh;height:100dvh;box-sizing:border-box;",
    "padding:calc(8px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(12px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));",
    "background:#fff;z-index:99999;overflow-x:hidden;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:manipulation;}",
    "#display_stage{touch-action:manipulation;}",
    ".jspsych-btn, .jspsych-btn-grid, .jspsych-btn-numpad, button{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;}",
    ".jspsych-display-element{display:flex;flex-direction:column;min-height:100%;font-family:Arial,sans-serif;font-size:16px;line-height:1.4;outline:none;}",
    ".jspsych-content-wrapper{display:flex;margin:auto;width:100%;}",
    ".jspsych-content{max-width:100%;text-align:center;margin:auto;}",
    ".jspsych-btn, .jspsych-btn-numpad{display:inline-block;padding:10px 14px;font-size:16px;cursor:pointer;background:#fff;color:#333;border:1px solid #ccc;border-radius:4px;}",
    ".jspsych-btn-grid{display:inline-block;width:64px;height:64px;line-height:64px;border:3px solid #000;font-size:24px;text-align:center;background:#fff;box-sizing:content-box;cursor:pointer;}",
    ".jspsych-btn-grid-responded{background:rgba(220,0,0,1);width:64px;height:64px;line-height:64px;border:3px solid #000;font-size:24px;text-align:center;pointer-events:none;box-sizing:content-box;}",
    ".jspsych-btn-cover,.whiteBox,.redBox{width:64px;height:64px;border:3px solid #000;box-sizing:content-box;}",
    ".redBox{background:rgba(220,0,0,1);}",
    ".whiteBox{background:#fff;}",
    "#task-load-fallback{position:relative;z-index:100000;background:#fff;color:#111;padding:24px 16px;font-family:Arial,sans-serif;font-size:18px;line-height:1.45;max-width:40em;}",
    "@media (hover:none),(pointer:coarse){.jspsych-btn-grid:hover{background:#fff;}.jspsych-btn:hover,.jspsych-btn-numpad:hover{background:#fff;border-color:#ccc;}}"
  ].join("");
  document.head.appendChild(style);
}

function removeStage() {
  var stage = document.getElementById("display_stage");
  var backdrop = document.getElementById("display_stage_background");
  if (stage && stage.parentNode) stage.parentNode.removeChild(stage);
  if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
  if (document.body) document.body.style.overflow = "";
}

function showLoadFailure(reason) {
  removeStage();
  var box = document.getElementById("task-load-fallback");
  if (!box) {
    box = document.createElement("div");
    box.id = "task-load-fallback";
    box.setAttribute("role", "alert");
    var host = document.getElementById(qthis.questionId) || document.body;
    host.insertBefore(box, host.firstChild);
  }
  while (box.firstChild) box.removeChild(box.firstChild);
  var title = document.createElement("p");
  var strong = document.createElement("b");
  strong.textContent = "The task could not be loaded.";
  title.appendChild(strong);
  var why = document.createElement("p");
  why.textContent = reason;
  var next = document.createElement("p");
  next.textContent = "Check your connection, then refresh this page. If it still does not load, press Next to continue the survey.";
  box.appendChild(title);
  box.appendChild(why);
  box.appendChild(next);
  if (typeof qthis.showNextButton === "function") qthis.showNextButton();
}

function loadScript(url) {
  return new Promise(function (resolve, reject) {
    var finished = false;
    function ok() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve();
    }
    function bad(message) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      reject(new Error(message));
    }
    var timer = setTimeout(function () {
      bad("Timed out after " + LOAD_TIMEOUT_MS + "ms loading " + url);
    }, LOAD_TIMEOUT_MS);

    if (window.jQuery && typeof jQuery.ajax === "function") {
      jQuery.ajax({
        url: url,
        dataType: "script",
        cache: true,
        timeout: LOAD_TIMEOUT_MS,
        success: function () { ok(); },
        error: function (xhr, status) {
          bad("Failed to load " + url + " (" + (status || "error") + ")");
        }
      });
      return;
    }

    var script = document.createElement("script");
    script.src = url;
    script.async = false;
    script.onload = function () { ok(); };
    script.onerror = function () { bad("Failed to load " + url); };
    document.head.appendChild(script);
  });
}

function createStage() {
  injectCriticalCss();
  if (document.body) document.body.style.overflow = "hidden";
  if (!document.getElementById("display_stage_background")) {
    var backdrop = document.createElement("div");
    backdrop.id = "display_stage_background";
    document.body.appendChild(backdrop);
  }
  var stage = document.getElementById("display_stage");
  if (!stage) {
    stage = document.createElement("div");
    stage.id = "display_stage";
    document.body.appendChild(stage);
  }
  stage.textContent = "";
  var msg = document.createElement("p");
  msg.id = "task-loading";
  msg.style.cssText = "font-family:Arial,sans-serif;font-size:18px;padding:24px 8px;";
  msg.textContent = "Loading the task…";
  stage.appendChild(msg);
}

function linkStylesheet() {
  var href = taskUrl("jspsych-6.0.4/css/jspsych_grid.css");
  var existing = document.querySelector('link[data-task-css="1"]');
  if (existing) return;
  var link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.setAttribute("data-task-css", "1");
  document.head.appendChild(link);
}

function initExp() {
  if (typeof jsPsych === "undefined" || typeof timeline === "undefined") {
    showLoadFailure("The task script loaded but did not start. Refresh the page and try again.");
    return;
  }
  jsPsych.init({
    timeline: timeline,
    display_element: "display_stage",
    use_webaudio: false,
    auto_preload: false,
    show_preload_progress_bar: false,
    on_finish: function () {
      try {
        var filterType = TASK_KIND === "trails" ? "trails" : "spatial-span-recall";
        var trials = jsPsych.data.get().filter([{ trial_type: filterType }]).values();
        window.QualtricsTaskData.writeTaskData(function (name, value) {
          Qualtrics.SurveyEngine.setEmbeddedData(name, value == null ? "" : String(value));
        }, TASK_KIND, trials);
      } catch (err) {
        try {
          Qualtrics.SurveyEngine.setEmbeddedData("task_save_error", String(err && err.message ? err.message : err));
        } catch (ignore) {}
      }
      try { jsPsych.data.displayData(); } catch (ignoreDisplay) {}
      removeStage();
      if (typeof qthis.clickNextButton === "function") qthis.clickNextButton();
    }
  });
}

function boot() {
  if (typeof qthis.hideNextButton === "function") qthis.hideNextButton();
  ensureViewport();
  createStage();
  linkStylesheet();
  var bundleUrl = taskUrl(TASK_BUNDLE);
  try {
    loadScript(bundleUrl).then(initExp).catch(function (err) {
      showLoadFailure(err && err.message ? err.message : "The task scripts did not load.");
    });
  } catch (err) {
    showLoadFailure(err && err.message ? err.message : "The task scripts did not load.");
  }
}

var inMobilePreview = window.frameElement && window.frameElement.id === "mobile-preview-view";
if (inMobilePreview) {
  if (typeof qthis.showNextButton === "function") qthis.showNextButton();
} else if (window.Qualtrics) {
  boot();
} else {
  showLoadFailure("This question is not running inside Qualtrics, so the task was not started.");
}
