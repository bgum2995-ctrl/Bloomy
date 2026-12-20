// Всё хранится в localStorage под одним ключом. version — для будущих миграций.
// Файлы анализов лежат отдельно, в IndexedDB (см. db.js).
const KEY = 'bloomy:v1';

const defaults = () => ({
  version: 1,
  settings: { waterGoal: 2000, glassSize: 250 },
  days: {}, // 'YYYY-MM-DD' -> { done: [id привычек], wins: [], rest, ... старые поля }
  cycle: { starts: [], length: 28, period: 5 },
  measurements: [], // { date, weight, arms, belly, waist, glutes, thigh }
  doctors: [], // { id, name, every, last }
  seenRewards: [], // месяцы 'YYYY-MM', итоги которых уже показаны
  profile: null, // ответы анкеты; { skipped: true } — анкету пропустили
  custom: [], // свои активности { id, name }
  milestones: [], // вехи серии { n, date } (из старой версии)
  goals: {}, // задачи плана 2027: id -> 'YYYY-MM-DD', когда отмечена
  myTasks: [], // свои задачи плана { id, m, sphere, text, badge }
  // Деньги вписываются в приложении и не попадают в код:
  // salary; fixed/events: [{ id, name, sum }]; funds: [{ id, name, start, target }] — накопления;
  // plan: 'YYYY-MM' -> { fundId: сумма }; saved: 'YYYY-MM' -> true;
  // flGoals: [{ id, name, sum }] — на что идёт фриланс по порядку; freelance: [{ id, date, amount, note }]
  money: { salary: 0, fixed: [], events: [], funds: [], plan: {}, saved: {}, flGoals: [], freelance: [], interest: [] }
});

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    return merge(JSON.parse(raw));
  } catch {
    return defaults();
  }
}

function merge(data) {
  const base = defaults();
  return {
    ...base,
    ...data,
    settings: { ...base.settings, ...data.settings },
    cycle: { ...base.cycle, ...data.cycle },
    money: { ...base.money, ...data.money }
  };
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Не удалось сохранить данные', e);
  }
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getSettings() {
  return state.settings;
}

export function updateSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  save();
}

export function getDay(key = todayKey()) {
  return { done: [], wins: [], rest: 0, ...state.days[key] };
}

export function updateDay(patch, key = todayKey()) {
  state.days[key] = { ...getDay(key), ...patch };
  save();
}

export function getAllDays() {
  return state.days;
}

// Разделы целиком: measurements, doctors, seenRewards, goals, money.
export const get = (part) => state[part];

export function set(part, value) {
  state[part] = value;
  save();
}

export const exportData = () => JSON.stringify(state, null, 2);

export function importData(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || !data.days) throw new Error('Это не файл Bloomy');
  state = merge(data);
  save();
}
