import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chooseLocalChineseVoice,
  currentRecitation,
  defaultRecitationState,
  moveRecitation,
  restoreRecitation,
} from "../src/lib/recitation-fixture.ts";

test("navigation clamps to authored sentence boundaries", () => {
  const initial = defaultRecitationState();
  assert.equal(currentRecitation(initial).sentences.length, 3);
  assert.equal(moveRecitation(initial, -1).index, 0);
  assert.equal(moveRecitation(initial, 1).index, 1);
  assert.equal(moveRecitation(initial, 99).index, 2);
});

test("fixture position/rate restore without autoplay or arbitrary content", () => {
  assert.deepEqual(restoreRecitation('{"id":"learning","index":1,"rate":1.2}'), {
    id: "learning",
    index: 1,
    rate: 1.2,
  });
  assert.deepEqual(restoreRecitation('{"id":"external","index":999,"rate":9}'), {
    id: "cooperation",
    index: 2,
    rate: 1,
  });
  assert.deepEqual(restoreRecitation("invalid"), defaultRecitationState());
});

test("only a Chinese local-service voice is chosen; remote/default/other language are denied", () => {
  const remote = { lang: "zh-CN", localService: false };
  const englishLocal = { lang: "en-US", localService: true };
  const local = { lang: "zh-TW", localService: true };
  assert.equal(chooseLocalChineseVoice([remote, englishLocal]), undefined);
  assert.equal(chooseLocalChineseVoice([]), undefined);
  assert.equal(chooseLocalChineseVoice([remote, englishLocal, local]), local);
});
