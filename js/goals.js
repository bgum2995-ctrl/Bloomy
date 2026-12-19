import { get, set, getDay, getAllDays, todayKey } from './storage.js';
import { YEAR, monthTasks } from './plan2027.js';
import { addDays, parseKey } from './util.js';

// Отметки задач плана: goals[id] = день, когда отмечено.
export const isDone = (id) => !!get('goals')[id];
export const doneDate = (id) => get('goals')[id] || null;

export function toggleGoal(id) {
  const goals = { ...get('goals') };
  if (goals[id]) delete goals[id];
  else goals[id] = todayKey();
  set('goals', goals);
}

// Какой месяц плана показывать: до 2027 года — январь, дальше текущий.
export function planMonth(date = new Date()) {
  if (date.getFullYear() < YEAR) return { m: 1, early: true };
  return { m: date.getMonth() + 1, early: false };
}

export function monthProgress(m) {
  const list = monthTasks(m);
  return { list, done: list.filter((t) => isDone(t.id)).length };
}

// Ежедневные отметки (скетч, языки, тренировка…) хранятся в days[].done.
export const weekStart = (key = todayKey()) => addDays(key, -((parseKey(key).getDay() + 6) % 7));

export function weekCount(id, key = todayKey()) {
  const days = getAllDays();
  const start = weekStart(key);
  let n = 0;
  for (let i = 0; i < 7; i++) if (days[addDays(start, i)]?.done?.includes(id)) n++;
  return n;
}

export function monthCount(id, month) {
  const days = getAllDays();
  return Object.keys(days).filter((k) => k.startsWith(month) && days[k].done?.includes(id)).length;
}

export const doneToday = (id) => getDay().done.includes(id);
