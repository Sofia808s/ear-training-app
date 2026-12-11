import test from 'node:test';
import assert from 'node:assert/strict';
import {recordActivity, readDaily, dailyState, greeting, setReminder, reminderDue, markReminderShown, GOAL_SECONDS, DAILY_KEY} from '../src/personal/daily.js';
import {musicSource} from '../src/personal/use-music-time.js';
import {collectExtras} from '../src/personal/backup-extras.js';

const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v))}; };
const at = (d, h = 12, min = 0) => new Date(2026, 11, d, h, min);

test('the daily goal fills from lessons, games, trainer and festival; wins are counted', () => {
  const s = memory();
  recordActivity('lesson', {seconds: 120, win: true}, at(11), s);
  recordActivity('game', {seconds: 100}, at(11), s);
  recordActivity('festival', {seconds: 60, win: true}, at(11), s);
  recordActivity('unknown', {seconds: 999}, at(11), s);
  let d = dailyState(at(11), readDaily(s));
  assert.equal(d.seconds, 280);
  assert.equal(d.wins, 2);
  assert.equal(d.done, false);
  assert.deepEqual(d.sources, {lesson: 120, game: 100, festival: 60});
  recordActivity('trainer', {seconds: 20}, at(11), s);
  d = dailyState(at(11), readDaily(s));
  assert.equal(d.seconds, GOAL_SECONDS);
  assert.equal(d.done, true);
  assert.equal(d.ratio, 1);
});

test('streak: days in a row with the goal reached; today still counts until it ends', () => {
  const s = memory();
  for (const day of [8, 9, 10]) recordActivity('lesson', {seconds: 300}, at(day), s);
  assert.equal(dailyState(at(11, 9), readDaily(s)).streak, 3, 'yesterday keeps the streak alive');
  recordActivity('game', {seconds: 300}, at(11), s);
  assert.equal(dailyState(at(11, 20), readDaily(s)).streak, 4);
  assert.equal(dailyState(at(13), readDaily(s)).streak, 0, 'a missed day ends the streak');
});

test('greeting follows the time of day', () => {
  assert.equal(greeting(at(11, 8)), 'Доброго ранку!');
  assert.equal(greeting(at(11, 14)), 'Час на 5 хвилин музики');
  assert.equal(greeting(at(11, 21)), 'Вечірній настрій для слуху');
});

test('reminder: after the chosen time, once a day, not when the goal is done', () => {
  const s = memory();
  setReminder({on: true, time: '19:30'}, s);
  assert.equal(reminderDue(at(11, 19, 0), readDaily(s)), false);
  assert.equal(reminderDue(at(11, 19, 31), readDaily(s)), true);
  markReminderShown(at(11, 19, 31), s);
  assert.equal(reminderDue(at(11, 20), readDaily(s)), false);
  assert.equal(reminderDue(at(12, 19, 45), readDaily(s)), true);
  recordActivity('lesson', {seconds: 300}, at(12, 18), s);
  assert.equal(reminderDue(at(12, 19, 45), readDaily(s)), false);
});

test('music time is counted only in lessons, games, trainer and festival; the record goes into backups', () => {
  assert.equal(musicSource('lesson'), 'lesson');
  assert.equal(musicSource('explore', 'game:pulse'), 'game');
  assert.equal(musicSource('explore', 'trainer'), 'trainer');
  assert.equal(musicSource('practice'), 'trainer');
  assert.equal(musicSource('festival'), 'festival');
  assert.equal(musicSource('explore', 'music'), null);
  assert.equal(musicSource('home'), null);
  const s = memory();
  recordActivity('lesson', {seconds: 30}, at(11), s);
  assert.ok(collectExtras(s).daily.days);
  assert.ok(s.getItem(DAILY_KEY));
});
