// Embedded-data helpers shared by the Qualtrics paste files and the node test.
// Qualtrics drops or cuts a field around 20 KB. This never shortens a JSON
// string without saying so in *_overflow and *_note.
(function (root) {
  var LIMIT = 20000;
  var PART_LIMIT = 18000;
  var KEEP = [
    "trial_type", "trial_index", "time_elapsed", "internal_node_id",
    "rt", "rt_clock", "rt_event",
    "trailsType", "gridSize", "randomOrder", "timeRT",
    "missBoxValue", "missExpectedValue", "missGridIndex", "missExpectedGridIndex",
    "missDistance", "missTimeRT",
    "set_size", "accuracy", "recall", "stimuli", "distance"
  ];
  var RT_SEMANTICS = "rt, timeRT, and missTimeRT are milliseconds from stimulus onset (performance.now) to pointerdown, not Date.now() at click. The press counts only if the finger is released within 12px, so a scroll is not a response. time_elapsed is still milliseconds since experiment start (Date). The trial ends when that tap is accepted, so it no longer includes the old click delay.";

  function utf8Bytes(str) {
    var bytes = 0;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) bytes += 1;
      else if (c < 0x800) bytes += 2;
      else if (c >= 0xD800 && c <= 0xDBFF) {
        bytes += 4;
        i += 1;
      } else bytes += 3;
    }
    return bytes;
  }

  function chunkUtf8(str, maxBytes) {
    var parts = [];
    var start = 0;
    while (start < str.length) {
      var end = Math.min(str.length, start + maxBytes);
      while (end > start && utf8Bytes(str.slice(start, end)) > maxBytes) {
        end = start + Math.max(1, Math.floor((end - start) * 0.9));
      }
      if (end === start) end = start + 1;
      parts.push(str.slice(start, end));
      start = end;
    }
    return parts;
  }

  function slimTrial(trial) {
    var out = {};
    for (var i = 0; i < KEEP.length; i++) {
      if (typeof trial[KEEP[i]] !== "undefined") out[KEEP[i]] = trial[KEEP[i]];
    }
    return out;
  }

  function saveTrialJson(setField, fieldName, trials) {
    var full = JSON.stringify(trials);
    var bytes = utf8Bytes(full);
    setField(fieldName + "_bytes", String(bytes));
    if (bytes <= LIMIT) {
      setField(fieldName, full);
      setField(fieldName + "_overflow", "0");
      return { overflow: false, bytes: bytes, stored: "full", json: full };
    }

    var minimal = [];
    for (var i = 0; i < trials.length; i++) minimal.push(slimTrial(trials[i]));
    var minJson = JSON.stringify(minimal);
    var minBytes = utf8Bytes(minJson);
    var parts = chunkUtf8(full, PART_LIMIT);
    setField(fieldName + "_parts", String(parts.length));
    for (var p = 0; p < parts.length; p++) {
      setField(fieldName + "_part" + (p + 1), parts[p]);
    }
    setField(fieldName + "_overflow", "1");
    if (minBytes <= LIMIT) {
      setField(fieldName, minJson);
      setField(fieldName + "_note", "Full trial JSON is " + bytes + " bytes, over the 20000 byte embedded-data limit. This field holds decoder fields only and was not cut. Reassemble " + fieldName + "_part1.." + fieldName + "_part" + parts.length + " for the full JSON. Summary fields are complete.");
      return { overflow: true, bytes: bytes, stored: "slim", parts: parts.length, json: minJson };
    }
    setField(fieldName, full);
    setField(fieldName + "_note", "Trial JSON is " + bytes + " bytes and still exceeds 20000 bytes after slimming. This script did not truncate it. Qualtrics may cut this one field. " + fieldName + "_part1.." + parts.length + " hold the full text in pieces under the limit, and the summary fields are complete.");
    return { overflow: true, bytes: bytes, stored: "full-over-limit", parts: parts.length, json: full };
  }

  function mean(nums) {
    if (!nums.length) return null;
    var sum = 0;
    for (var i = 0; i < nums.length; i++) sum += Number(nums[i]);
    return sum / nums.length;
  }

  function writeTrails(setField, trials) {
    var saved = saveTrialJson(setField, "TrailsAB", trials);
    var rts = [];
    var missBoxes = [];
    var distances = [];
    var secsByType = {};
    for (var i = 0; i < trials.length; i++) {
      var t = trials[i];
      rts.push(t.rt);
      missBoxes.push(t.missBoxValue);
      var misses = t.missDistance || [];
      for (var j = 0; j < misses.length; j++) distances.push(misses[j]);
      if (t.trailsType != null && typeof t.time_elapsed === "number") {
        secsByType[t.trailsType] = t.time_elapsed / 1000;
      }
    }
    setField("rt", JSON.stringify(rts));
    setField("missBoxValue", JSON.stringify(missBoxes));
    var missMean = mean(distances);
    setField("missDistanceMean", missMean == null ? "" : String(missMean));
    var letters = ["A", "B"];
    for (var L = 0; L < letters.length; L++) {
      var letter = letters[L];
      var secs = secsByType[letter];
      setField("Grid" + letter + "_secs", secs == null ? "" : String(secs));
      setField("Grid" + letter + "_secsinv", (typeof secs === "number" && secs > 0) ? String(1 / secs) : "");
    }
    setField("rt_semantics", RT_SEMANTICS);
    return saved;
  }

  function writeSpatial(setField, trials) {
    var saved = saveTrialJson(setField, "SpatialSpan", trials);
    if (!saved.overflow) {
      setField("data", saved.json);
    } else {
      setField("data_note", "See SpatialSpan. The recall JSON exceeded one embedded-data field.");
    }
    var bins = { "3": [], "4": [], "5": [] };
    for (var i = 0; i < trials.length; i++) {
      var t = trials[i];
      if (!t || t.trial_type !== "spatial-span-recall" || t.set_size == null) continue;
      var key = String(t.set_size);
      if (bins[key]) bins[key].push(Number(t.accuracy));
    }
    var keys = ["3", "4", "5"];
    for (var k = 0; k < keys.length; k++) {
      var arr = bins[keys[k]];
      var value = "";
      if (arr.length) value = String(mean(arr) / Number(keys[k]));
      setField("SpatialSpan" + keys[k] + "_perc_accuracy", value);
    }
    setField("rt_semantics", RT_SEMANTICS);
    return saved;
  }

  function writeTaskData(setField, kind, trials) {
    if (kind === "trails") return writeTrails(setField, trials);
    if (kind === "spatial") return writeSpatial(setField, trials);
    throw new Error("Unknown task kind: " + kind);
  }

  var api = {
    LIMIT: LIMIT,
    RT_SEMANTICS: RT_SEMANTICS,
    utf8Bytes: utf8Bytes,
    chunkUtf8: chunkUtf8,
    writeTaskData: writeTaskData
  };
  root.QualtricsTaskData = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : this);
