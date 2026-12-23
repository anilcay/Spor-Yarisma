import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS } from '../src/questions.ts';
import {
  LEVELS, PRIZES, advance, applyCrowd, applyRedCard, bankedScore, newRun, revive, safeScore, secondsFor, tierOf,
} from '../src/engine.ts';

/** Tekrarlanabilir rastgele sayı üreteci. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('soru havuzu: 300 soru, her zorlukta 100, kimlikler benzersiz', () => {
  assert.equal(QUESTIONS.length, 300);
  for (const tier of [1, 2, 3]) assert.equal(QUESTIONS.filter((q) => q.tier === tier).length, 100);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, 300);
});

test('her sorunun dört farklı şıkkı var ve metinler ekrana sığacak uzunlukta', () => {
  for (const q of QUESTIONS) {
    assert.equal(new Set([q.answer, ...q.wrong]).size, 4, q.text);
    assert.ok(q.text.length <= 110, `uzun soru (${q.text.length}): ${q.text}`);
    for (const o of [q.answer, ...q.wrong]) assert.ok(o.length <= 34, `uzun şık: ${o}`);
  }
});

test('puanlar: çekilen son puanı, elenen son barajı alır', () => {
  assert.equal(bankedScore(0), 0);
  assert.equal(bankedScore(7), 30_000);
  assert.equal(safeScore(4), 0);
  assert.equal(safeScore(5), 10_000);
  assert.equal(safeScore(9), 10_000);
  assert.equal(safeScore(10), 100_000);
  assert.equal(PRIZES.at(-1), 1_000_000);
  assert.deepEqual([0, 5, 14].map(secondsFor), [30, 45, 60]);
});

test('tam yarışma: soru tekrar etmez, zorluk doğru, aynı spor arka arkaya gelmez', () => {
  for (let s = 0; s < 300; s++) {
    const rng = seeded(s);
    let run = newRun(QUESTIONS, [], rng);
    for (let i = 0; i < LEVELS; i++) {
      assert.equal(run.round.question.tier, tierOf(i));
      assert.equal(run.round.options[run.round.correct], run.round.question.answer);
      if (i > 0) assert.notEqual(run.sports.at(-1), run.sports.at(-2));
      if (i < LEVELS - 1) run = advance(run, QUESTIONS, [], rng);
    }
    assert.equal(new Set(run.used).size, LEVELS);
  }
});

test('son görülen sorular, havuzda yenisi varken gelmez', () => {
  const seen = QUESTIONS.filter((q) => q.tier === 1).slice(0, 95).map((q) => q.id);
  for (let s = 0; s < 100; s++) assert.ok(!seen.includes(newRun(QUESTIONS, seen, seeded(s)).used[0]!));
  // Hepsi görülmüşse oyun yine de soru bulur.
  assert.ok(newRun(QUESTIONS, QUESTIONS.map((q) => q.id), seeded(1)).round.question);
});

test('Kırmızı Kart iki yanlış şıkkı atar, doğruyu asla atmaz, bir kez kullanılır', () => {
  for (let s = 0; s < 500; s++) {
    const rng = seeded(s);
    const run = applyRedCard(newRun(QUESTIONS, [], rng), rng);
    assert.equal(run.round.removed.filter(Boolean).length, 2);
    assert.equal(run.round.removed[run.round.correct], false);
    assert.equal(run.redCard, false);
    assert.equal(applyRedCard(run, rng), run);
  }
});

test('Tribün oyları 100 eder, atılan şıkka oy gitmez, kolay soruda çoğunlukla haklıdır', () => {
  let right = 0;
  for (let s = 0; s < 2000; s++) {
    const rng = seeded(s);
    let run = newRun(QUESTIONS, [], rng);
    if (s % 2) run = applyRedCard(run, rng);
    run = applyCrowd(run, rng);
    const votes = run.round.votes!;
    assert.equal(votes.reduce((a, b) => a + b, 0), 100);
    run.round.removed.forEach((r, i) => r && assert.equal(votes[i], 0));
    assert.ok(votes.every((v) => v >= 0));
    const max = Math.max(...votes);
    assert.equal(votes.filter((v) => v === max).length, 1);
    if (votes[run.round.correct] === max) right++;
  }
  assert.ok(right / 2000 > 0.92 && right / 2000 < 0.98, String(right));
});

test('geri dönüş: aynı basamak, yeni soru, jokerler yenilenmez, ikinci kez olmaz', () => {
  const rng = seeded(7);
  let run = advance(applyRedCard(newRun(QUESTIONS, [], rng), rng), QUESTIONS, [], rng);
  const before = run.round.question.id;
  run = revive(run, QUESTIONS, [], rng);
  assert.equal(run.level, 1);
  assert.notEqual(run.round.question.id, before);
  assert.equal(run.redCard, false);
  assert.equal(run.crowd, true);
  assert.throws(() => revive(run, QUESTIONS, [], rng));
});
