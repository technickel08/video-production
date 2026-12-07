// Posting slots follow the owner's timezone, not the server's.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.VA_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'va-tz-'));
const { zonedTime, zonedParts, startOfZonedDay } = await import('../src/tz.ts');
const { nextSlot } = await import('../src/pipeline.ts');

const project = (over: Record<string, any> = {}) => ({ id: 999, post_times: ['18:00'], post_days: [0, 1, 2, 3, 4, 5, 6], ...over }) as any;

test('zonedTime converts wall-clock time to UTC', () => {
  assert.equal(zonedTime(2026, 11, 23, 18, 0, 'Asia/Kolkata').toISOString(), '2026-11-23T12:30:00.000Z');
  assert.equal(zonedTime(2026, 11, 23, 18, 0, 'UTC').toISOString(), '2026-11-23T18:00:00.000Z');
  // New York: EDT (-4) before 1 Nov 2026, EST (-5) after.
  assert.equal(zonedTime(2026, 10, 31, 18, 0, 'America/New_York').toISOString(), '2026-10-31T22:00:00.000Z');
  assert.equal(zonedTime(2026, 11, 1, 18, 0, 'America/New_York').toISOString(), '2026-11-01T23:00:00.000Z');
});

test('zonedParts and startOfZonedDay', () => {
  const z = zonedParts(new Date('2026-11-23T20:00:00Z'), 'Asia/Kolkata'); // 01:30 on the 24th in India
  assert.deepEqual([z.d, z.h, z.mi, z.weekday], [24, 1, 30, 2]);
  assert.equal(startOfZonedDay(new Date('2026-11-23T20:00:00Z'), 'Asia/Kolkata').toISOString(), '2026-11-23T18:30:00.000Z');
});

test('nextSlot uses the owner timezone', () => {
  assert.equal(nextSlot(project(), undefined, new Date('2026-11-23T08:00:00Z'), 'Asia/Kolkata'), '2026-11-23T12:30:00.000Z');
  // Already past 18:00 IST → next day.
  assert.equal(nextSlot(project(), undefined, new Date('2026-11-23T13:00:00Z'), 'Asia/Kolkata'), '2026-11-24T12:30:00.000Z');
  // Across the US DST change.
  assert.equal(nextSlot(project(), undefined, new Date('2026-10-31T23:00:00Z'), 'America/New_York'), '2026-11-01T23:00:00.000Z');
});

test('nextSlot checks post_days against the local weekday', () => {
  // 2026-11-23T20:00Z is still Monday in UTC but already Tuesday in India. Only Tuesdays allowed.
  const p = project({ post_times: ['09:00'], post_days: [2] });
  assert.equal(nextSlot(p, undefined, new Date('2026-11-23T20:00:00Z'), 'Asia/Kolkata'), '2026-11-24T03:30:00.000Z');
  assert.equal(nextSlot(p, undefined, new Date('2026-11-23T20:00:00Z'), 'UTC'), '2026-11-24T09:00:00.000Z');
});
