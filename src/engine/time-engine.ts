import { TIME } from '../config/balance';
import type { L } from '../types';

export const DAY = 1440;
export const WEEKDAYS: L[] = [
  ['Segunda', 'Monday'], ['Terça', 'Tuesday'], ['Quarta', 'Wednesday'], ['Quinta', 'Thursday'],
  ['Sexta', 'Friday'], ['Sábado', 'Saturday'], ['Domingo', 'Sunday'],
];

/** Único lugar que interpreta o relógio virtual. */
export function calendar(time: number) {
  const day = Math.floor(time / DAY);
  const minuteOfDay = time - day * DAY;
  const hour = Math.floor(minuteOfDay / 60);
  const weekday = day % 7;
  const holiday = TIME.holidays.find((h) => h.day === (day % TIME.yearDays) + 1) ?? null;
  const weekend = weekday >= 5;
  const business = !weekend && !holiday;
  return {
    day: day + 1, hour, minute: Math.floor(minuteOfDay % 60), minuteOfDay, weekday, weekend, holiday, business,
    overtime: !business || hour < TIME.workStart || hour >= TIME.workEnd,
    night: hour >= TIME.bedHour || hour < TIME.wakeHour,
    daysToPay: TIME.monthDays - (day % TIME.monthDays),
  };
}
export const clockLabel = (time: number) => {
  const c = calendar(time);
  return `${String(c.hour).padStart(2, '0')}:${String(c.minute >= 58 ? 58 : Math.floor(c.minute / 10) * 10).padStart(2, '0')}`;
};
/** Minutos virtuais correspondentes a um intervalo real. */
export const virtualMinutes = (realSeconds: number, speed: number, sleeping: boolean, secondsPerDay: number = TIME.realSecondsPerDay) =>
  (realSeconds / secondsPerDay) * DAY * speed * (sleeping ? TIME.sleepBoost : 1);
