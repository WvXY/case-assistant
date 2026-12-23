import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTimePreview, getTimeZone, resolveWallTime, zonedTime } from './timeConverter';

function zone(name: string) {
  const result = getTimeZone(name);
  assert.ok(result, name);
  return result;
}

test('converts fractional offsets and seconds across a year boundary', () => {
  const [ms] = resolveWallTime('2028-01-01', '00:10:07', zone('Asia/Kathmandu'));
  assert.equal(new Date(ms).toISOString(), '2027-12-31T18:25:07.000Z');
  assert.equal(zonedTime(ms, zone('-0330')).text, '2027-12-31 14:55:07 UTC-03:30');
  assert.equal(zonedTime(ms, zone('UTC+05:45')).text, '2028-01-01 00:10:07 UTC+05:45');
});

test('uses the actual date for both source and destination DST', () => {
  const et = zone('ET');
  const london = zone('Europe/London');
  const [march] = resolveWallTime('2025-03-20', '08:00', et);
  const [april] = resolveWallTime('2025-04-20', '08:00', et);
  assert.equal(zonedTime(march, london).time, '12:00');
  assert.equal(zonedTime(april, london).time, '13:00');
  assert.equal(zonedTime(march, zone('EST')).time, '07:00');
});

test('never invents times during gaps or silently chooses one side of a fold', () => {
  const eastern = zone('America/New_York');
  assert.deepEqual(resolveWallTime('2025-03-09', '02:15', eastern), []);
  const fold = resolveWallTime('2025-11-02', '01:15', eastern);
  assert.deepEqual(fold.map(ms => zonedTime(ms, zone('UTC')).time), ['05:15', '06:15']);
  assert.deepEqual(fold.map(ms => zonedTime(ms, eastern).text), [
    '2025-11-02 01:15 America/New_York (UTC-04:00)',
    '2025-11-02 01:15 America/New_York (UTC-05:00)',
  ]);
});

test('handles non-hour clock changes and skipped calendar days', () => {
  const island = zone('Australia/Lord_Howe');
  assert.deepEqual(resolveWallTime('2025-10-05', '02:10', island), []);
  const [first, second] = resolveWallTime('2025-04-06', '01:45', island);
  assert.equal(second - first, 30 * 60_000);
  assert.deepEqual(resolveWallTime('2011-12-30', '12:00', zone('Pacific/Apia')), []);
});

test('rejects ambiguous zones, invalid offsets, impossible dates and clock rollover', () => {
  for (const name of ['', 'Not/AZone', 'IST', 'CST', 'UTC+14:30', '-09:60', 'UTC+']) {
    assert.equal(getTimeZone(name), null);
  }
  const utc = zone('UTC');
  assert.throws(() => resolveWallTime('2025-02-29', '12:00', utc), RangeError);
  assert.throws(() => resolveWallTime('2024-02-29', '24:00', utc), RangeError);
  assert.throws(() => resolveWallTime('2024-02-29', '12:00:60', utc), RangeError);
  assert.equal(resolveWallTime('2024-02-29', '00:00', utc).length, 1);
});

test('preview only appends to verbatim spans; preserves whitespace, duplicates and uncertain text', () => {
  const stamp = { originalText: '2025-11-02 08:00 UTC', date: '2025-11-02', time: '08:00', sourceTimezone: 'UTC' };
  const ambiguous = { ...stamp, originalText: '2025-11-02 01:15 ET', time: '01:15', sourceTimezone: 'ET' };
  const original = `  ${stamp.originalText}\r\n${ambiguous.originalText} → later? ${stamp.originalText}\t`;
  const result = buildTimePreview(original, zone('UTC+05:30'), [
    null, { ...stamp, originalText: '2025-11-02 08:00 GMT' }, stamp, ambiguous,
    { ...stamp, originalText: 'later?' }, { ...stamp, time: '27:00' }, stamp,
  ]);
  assert.equal(result.convertedText, original.replaceAll(stamp.originalText, `${stamp.originalText} [2025-11-02 13:30 UTC+05:30]`));
  assert.equal(result.conversions.length, 2);
  assert.equal(buildTimePreview(original, zone('UTC'), []).convertedText, original);
  assert.throws(() => buildTimePreview(original, zone('UTC'), { text: 'rewrite' }));
});

test('does not add a model-supplied zone or year missing from the notes', () => {
  for (const originalText of ['2028-01-15 16:00', '15 January 16:00 UTC']) {
    const match = { originalText, date: '2028-01-15', time: '16:00', sourceTimezone: 'UTC' };
    assert.deepEqual(buildTimePreview(originalText, zone('Europe/Lisbon'), [match]), {
      convertedText: originalText, conversions: [],
    });
  }
});
