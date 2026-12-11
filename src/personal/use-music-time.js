// Counts real music time for «Мета дня»: while a lesson, game, trainer or the festival is open,
// the window is visible and the learner touched or typed within the last 90 s (7.5 min while sound plays),
// five seconds are added every five seconds. Nothing is counted in the background.
import {useEffect} from 'react';
import {recordActivity, reminderDue, markReminderShown, readDaily, goalMinutes} from './daily.js';
import {audioStatus} from '../core/playback-status.js';

const STEP = 5000, IDLE = 90000;

export function musicSource(screen, routeId = '') {
  if (screen === 'lesson') return 'lesson';
  if (screen === 'festival') return 'festival';
  if (screen === 'practice') return 'trainer';
  if (screen === 'explore') {
    const area = String(routeId || '').split(':')[0];
    if (area === 'game') return 'game';
    if (area === 'trainer') return 'trainer';
  }
  return null;
}

export function useMusicTime(source) {
  useEffect(() => {
    if (!source) return undefined;
    let last = Date.now(), playing = false;
    const mark = () => { last = Date.now(); };
    const off = audioStatus?.subscribe?.(state => { playing = state === 'playing'; if (playing) mark(); });
    ['pointerdown', 'keydown'].forEach(e => window.addEventListener(e, mark, true));
    const id = setInterval(() => {
      if (document.hidden || Date.now() - last > (playing ? 5 * IDLE : IDLE)) return;
      recordActivity(source, {seconds: STEP / 1000});
    }, STEP);
    return () => { clearInterval(id); ['pointerdown', 'keydown'].forEach(e => window.removeEventListener(e, mark, true)); off?.(); };
  }, [source]);
}

/** Reminder at the chosen time: a system notification when allowed and the app is in the
 *  background, otherwise a gentle reminder inside the app. Calls onInApp() for the latter. */
export function useReminders(onInApp) {
  useEffect(() => {
    const check = async () => {
      const now = new Date();
      if (!reminderDue(now, readDaily())) return;
      const allowed = typeof Notification !== 'undefined' && Notification.permission === 'granted';
      if (allowed && document.hidden) {
        markReminderShown(now);
        const title = `Час на ${goalMinutes()} хвилин музики`, body = 'Один урок або гра — і серія триває.';
        try {
          const reg = await navigator.serviceWorker?.getRegistration?.();
          if (reg?.showNotification) await reg.showNotification(title, {body, icon: '/icons/icon-192.png', tag: 'daily-reminder'});
          else new Notification(title, {body, tag: 'daily-reminder'});
        } catch { /* the in-app reminder still appears on return */ }
        return;
      }
      if (!document.hidden) { markReminderShown(now); onInApp(); }
    };
    check();
    const id = setInterval(check, 60000);
    const visible = () => { if (!document.hidden) check(); };
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('focus', visible);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', visible); window.removeEventListener('focus', visible); };
  }, [onInApp]);
}
