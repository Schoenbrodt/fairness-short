import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Papa from 'papaparse'

import {
  calculateMetrics,
  findThresholdForMetric,
  linkThresholds,
  overallAccuracy,
} from './calculateMetrics.js'
import { getDisplayData, getGroupLabel, getOutcomeLabel } from './translateData.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const csv = fs.readFileSync(path.join(here, '../../public/data/distribution.csv'), 'utf8')
const data = Papa.parse(csv, {
  header: true,
  dynamicTyping: true,
  skipEmptyLines: true,
}).data

function countBy(rows, key) {
  return rows.reduce((counts, row) => {
    counts[row[key]] = (counts[row[key]] ?? 0) + 1
    return counts
  }, {})
}

function pick(metrics) {
  return {
    tp: metrics.tp,
    fp: metrics.fp,
    fn: metrics.fn,
    tn: metrics.tn,
    total: metrics.total,
    accuracy: metrics.accuracy,
    positiveRate: metrics.positiveRate,
    truePositiveRate: metrics.truePositiveRate,
    falsePositiveRate: metrics.falsePositiveRate,
  }
}

test('dataset has 400 applications, two equal groups and 100/100 outcomes per group', () => {
  assert.equal(data.length, 400)
  assert.deepEqual(countBy(data, 'group'), { pinkville: 200, greenfield: 200 })

  for (const group of ['pinkville', 'greenfield']) {
    const rows = data.filter((row) => row.group === group)
    assert.deepEqual(countBy(rows, 'outcome'), { suitable: 100, unsuitable: 100 })
  }

  assert.ok(data.every((row) => Number.isFinite(row.score) && row.score >= 0 && row.score <= 100))
  assert.deepEqual(new Set(data.map((row) => row.outcome)), new Set(['suitable', 'unsuitable']))
})

test('calculates the confusion matrix and metrics at threshold 70', () => {
  assert.deepEqual(pick(calculateMetrics(data, 'pinkville', 70)), {
    tp: 23,
    fp: 1,
    fn: 77,
    tn: 99,
    total: 200,
    accuracy: 61,
    positiveRate: 12,
    truePositiveRate: 23,
    falsePositiveRate: 1,
  })

  assert.deepEqual(pick(calculateMetrics(data, 'greenfield', 70)), {
    tp: 9,
    fp: 1,
    fn: 91,
    tn: 99,
    total: 200,
    accuracy: 54,
    positiveRate: 5,
    truePositiveRate: 9,
    falsePositiveRate: 1,
  })
})

test('confusion-matrix counts add up to the group size and the full dataset has 400 rows', () => {
  const group = calculateMetrics(data, 'pinkville', 60)
  assert.equal(group.total, 200)
  assert.equal(group.tp + group.fp + group.fn + group.tn, 200)

  const all = calculateMetrics(data, null, 70)
  assert.equal(all.total, 400)
  assert.equal(all.tp + all.fp + all.fn + all.tn, 400)
})

test('an empty group returns zeroes rather than NaN', () => {
  assert.deepEqual(calculateMetrics(data, 'unknown', 70), {
    tp: 0,
    fp: 0,
    fn: 0,
    tn: 0,
    total: 0,
    accuracy: 0,
    positiveRate: 0,
    truePositiveRate: 0,
    falsePositiveRate: 0,
  })
})

test('finds the closest threshold and reports that it is approximate', () => {
  const result = findThresholdForMetric(data, 'greenfield', 'positiveRate', 35, {
    reference: 60,
  })
  assert.deepEqual(result, { threshold: 57, exact: false, metricValue: 36 })
  assert.ok(result.threshold >= 10 && result.threshold <= 100)
})

test('breaks ties by the reference threshold, then by the higher threshold', () => {
  // Women reach a 2 % invitation rate at both 73 and 74.
  assert.equal(
    findThresholdForMetric(data, 'greenfield', 'positiveRate', 2, { reference: 73 }).threshold,
    73
  )
  assert.equal(
    findThresholdForMetric(data, 'greenfield', 'positiveRate', 2, { reference: 60 }).threshold,
    73
  )
  assert.equal(
    findThresholdForMetric(data, 'greenfield', 'positiveRate', 2, { reference: null }).threshold,
    74
  )
})

test('marks an achievable target as exact', () => {
  const target = calculateMetrics(data, 'greenfield', 53).positiveRate
  const result = findThresholdForMetric(data, 'greenfield', 'positiveRate', target, {
    reference: 60,
  })
  assert.equal(result.exact, true)
  assert.equal(result.metricValue, target)
  assert.equal(
    calculateMetrics(data, 'greenfield', result.threshold).positiveRate,
    target
  )
})

test('respects the requested threshold range', () => {
  const result = findThresholdForMetric(data, 'greenfield', 'positiveRate', 35, {
    min: 60,
    max: 80,
    reference: 60,
  })
  assert.ok(result.threshold >= 60 && result.threshold <= 80)

  const impossible = findThresholdForMetric(data, 'greenfield', 'positiveRate', -100, {
    reference: 60,
  })
  assert.ok(impossible.threshold >= 10 && impossible.threshold <= 100)
  assert.equal(impossible.exact, false)
})

test('adds display labels without changing the canonical keys', () => {
  const display = getDisplayData(
    [{ score: 50, group: 'pinkville', outcome: 'suitable' }],
    'en'
  )
  assert.equal(display[0].group, 'pinkville')
  assert.equal(display[0].outcome, 'suitable')
  assert.equal(display[0].groupLabel, 'Male')
  assert.equal(display[0].outcomeLabel, 'Suitable')

  assert.equal(getOutcomeLabel('unsuitable', 'de'), 'Nicht geeignet')
  assert.equal(getGroupLabel('pinkville', 'de'), 'Männlich')
  assert.equal(getGroupLabel('greenfield', 'de'), 'Weiblich')
  assert.equal(getGroupLabel('pinkville', 'en'), 'Male')
  assert.equal(getGroupLabel('greenfield', 'en'), 'Female')
})

test('links both directions: the moved slider drives the other group', () => {
  const forward = linkThresholds(data, 'samePositiveRates', 'pinkville', 70)
  assert.equal(forward.targetGroup, 'greenfield')
  assert.equal(forward.threshold, 65)

  const backward = linkThresholds(data, 'samePositiveRates', 'greenfield', forward.threshold)
  assert.equal(backward.targetGroup, 'pinkville')
  assert.equal(backward.threshold, 70)
})

test('the linked pair keeps the metric as close as the discrete scores allow', () => {
  // 60 is the interesting case: no threshold in the other group hits 62 % exactly.
  for (const start of [40, 60, 70, 85]) {
    const link = linkThresholds(data, 'sameTruePositiveRates', 'pinkville', start)
    const source = calculateMetrics(data, 'pinkville', start)
    const target = calculateMetrics(data, link.targetGroup, link.threshold)
    const diff = Math.abs(target.truePositiveRate - source.truePositiveRate)

    assert.ok(diff <= 1, `hit rate differs by more than one point for ${start}`)
    assert.equal(link.exact, diff === 0)
  }
})

test('sameThresholds copies the moved value instead of searching', () => {
  for (const sourceGroup of ['pinkville', 'greenfield']) {
    const link = linkThresholds(data, 'sameThresholds', sourceGroup, 55)
    assert.equal(link.threshold, 55)
    assert.equal(link.exact, true)
    assert.equal(link.targetGroup, sourceGroup === 'pinkville' ? 'greenfield' : 'pinkville')
  }
})

test('sameAccuracies links by accuracy in both directions', () => {
  const forward = linkThresholds(data, 'sameAccuracies', 'pinkville', 70)
  assert.equal(forward.targetGroup, 'greenfield')

  const menAccuracy = calculateMetrics(data, 'pinkville', 70).accuracy
  const womenAccuracy = calculateMetrics(data, 'greenfield', forward.threshold).accuracy
  assert.ok(Math.abs(womenAccuracy - menAccuracy) <= 1)
  assert.equal(forward.exact, womenAccuracy === menAccuracy)

  const backward = linkThresholds(data, 'sameAccuracies', 'greenfield', forward.threshold)
  assert.equal(backward.targetGroup, 'pinkville')
  const backAccuracy = calculateMetrics(data, 'pinkville', backward.threshold).accuracy
  assert.ok(Math.abs(backAccuracy - womenAccuracy) <= 1)
})

test('tie-break prefers the threshold near the slider that was moved', () => {
  // Women at 56 reach 65 % accuracy; the men reach it at 43 and at 67. 67 is closer to 56.
  const link = linkThresholds(data, 'sameAccuracies', 'greenfield', 56)
  assert.equal(link.threshold, 67)
  assert.equal(
    calculateMetrics(data, 'pinkville', link.threshold).accuracy,
    calculateMetrics(data, 'greenfield', 56).accuracy
  )
})

test('sameFalsePositiveRates links by the rate of unsuitable invitations in both directions', () => {
  // Men at 63: 5 of 100 unsuitable men are invited. Women reach exactly 5 at 65.
  const forward = linkThresholds(data, 'sameFalsePositiveRates', 'pinkville', 63)
  assert.equal(forward.targetGroup, 'greenfield')
  assert.equal(forward.threshold, 65)
  assert.equal(forward.metricValue, 5)
  assert.equal(forward.exact, true)

  for (const start of [45, 50, 57, 60]) {
    const link = linkThresholds(data, 'sameFalsePositiveRates', 'greenfield', start)
    const source = calculateMetrics(data, 'greenfield', start)
    const target = calculateMetrics(data, 'pinkville', link.threshold)
    assert.equal(link.targetGroup, 'pinkville')
    assert.ok(Math.abs(target.falsePositiveRate - source.falsePositiveRate) <= 1)
  }
})

test('overall accuracy pools both groups, each with its own threshold', () => {
  // 63/63: men 50 TP + 95 TN, women 26 TP + 92 TN = 263 of 400 → 66 %.
  const men = calculateMetrics(data, 'pinkville', 63)
  const women = calculateMetrics(data, 'greenfield', 63)
  assert.equal(overallAccuracy(men, women), 66)
  // Different thresholds: 60/64 → (62 + 91 + 23 + 94) / 400 = 67.5 % → 67 %: halves round
  // down, like every percentage in calculateMetrics.
  assert.equal(
    overallAccuracy(calculateMetrics(data, 'pinkville', 60), calculateMetrics(data, 'greenfield', 64)),
    67
  )
})
