"use strict";

const assert = require("assert");
const api = require("../../qualtrics/embedded-data.js");

function capture(kind, trials) {
  const fields = {};
  api.writeTaskData(function (name, value) {
    fields[name] = value;
  }, kind, trials);
  return fields;
}

{
  const parts = api.chunkUtf8("a".repeat(50000), 18000);
  assert.strictEqual(parts.join(""), "a".repeat(50000));
  parts.forEach(function (part) {
    assert.ok(api.utf8Bytes(part) <= 18000);
  });
  assert.strictEqual(api.utf8Bytes("a"), 1);
  assert.strictEqual(api.utf8Bytes("é"), 2);
}

{
  const fields = capture("trails", [
    { trial_type: "trails", trailsType: "A", time_elapsed: 2500, rt: 100, missBoxValue: [], missDistance: [1, 2] },
    { trial_type: "trails", trailsType: "B", time_elapsed: 4000, rt: 200, missBoxValue: [3], missDistance: [] }
  ]);
  const trials = JSON.parse(fields.TrailsAB);
  assert.strictEqual(trials.length, 2);
  assert.strictEqual(trials[0].trial_type, "trails");
  assert.strictEqual(trials[0].trailsType, "A");
  assert.strictEqual(trials[1].trailsType, "B");
  assert.strictEqual(fields.TrailsAB_overflow, "0");
  assert.strictEqual(fields.TrailsAB_parts, undefined);
  assert.strictEqual(fields.GridA_secs, "2.5");
  assert.strictEqual(fields.GridB_secs, "4");
  assert.strictEqual(fields.GridA_secsinv, String(1 / 2.5));
  assert.strictEqual(fields.GridB_secsinv, String(1 / 4));
  assert.strictEqual(fields.missDistanceMean, "1.5");
  assert.deepStrictEqual(JSON.parse(fields.rt), [100, 200]);
  assert.deepStrictEqual(JSON.parse(fields.missBoxValue), [[], [3]]);
  assert.ok(fields.rt_semantics.indexOf("pointerdown") !== -1);
  assert.ok(fields.rt_semantics.indexOf("performance.now") !== -1);
  assert.ok(fields.rt_semantics.indexOf("time_elapsed") !== -1);
  assert.ok(api.utf8Bytes(fields.TrailsAB) <= api.LIMIT);
}

{
  const bulky = [];
  for (let i = 0; i < 5; i++) {
    bulky.push({
      trial_type: "spatial-span-recall",
      set_size: 3,
      accuracy: 2,
      time_elapsed: 1000 + i,
      rt: 500,
      recall: ["0", "1", "2"],
      extra: "x".repeat(5000)
    });
  }
  const fields = capture("spatial", bulky);
  assert.strictEqual(fields.SpatialSpan_overflow, "1");
  assert.ok(Number(fields.SpatialSpan_bytes) > api.LIMIT);
  const stored = JSON.parse(fields.SpatialSpan);
  assert.strictEqual(stored.length, 5);
  assert.strictEqual(stored[0].trial_type, "spatial-span-recall");
  assert.strictEqual(stored[0].set_size, 3);
  assert.strictEqual(stored[0].accuracy, 2);
  assert.strictEqual(stored[0].extra, undefined);
  assert.ok(api.utf8Bytes(fields.SpatialSpan) <= api.LIMIT);
  const n = Number(fields.SpatialSpan_parts);
  assert.ok(n >= 2);
  let rebuilt = "";
  for (let i = 1; i <= n; i++) {
    const part = fields["SpatialSpan_part" + i];
    assert.ok(api.utf8Bytes(part) <= 18000);
    rebuilt += part;
  }
  const full = JSON.parse(rebuilt);
  assert.strictEqual(full.length, 5);
  assert.strictEqual(full[0].extra.length, 5000);
  assert.strictEqual(fields.SpatialSpan3_perc_accuracy, String(2 / 3));
  assert.strictEqual(fields.SpatialSpan4_perc_accuracy, "");
  assert.strictEqual(fields.SpatialSpan5_perc_accuracy, "");
  assert.ok(fields.SpatialSpan_note.indexOf("not") !== -1 || fields.SpatialSpan_note.indexOf("over") !== -1);
  assert.strictEqual(fields.data, undefined);
}

{
  const fields = capture("spatial", [
    { trial_type: "spatial-span-recall", set_size: 4, accuracy: 2, time_elapsed: 10, rt: 1 },
    { trial_type: "spatial-span-recall", set_size: 4, accuracy: 4, time_elapsed: 20, rt: 1 }
  ]);
  assert.strictEqual(fields.SpatialSpan_overflow, "0");
  assert.strictEqual(fields.data, fields.SpatialSpan);
  assert.strictEqual(fields.SpatialSpan4_perc_accuracy, String((3 / 4)));
}

console.log("embedded-data tests passed");
