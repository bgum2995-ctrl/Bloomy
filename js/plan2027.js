// План на 2027 год: ежедневные привычки и общие задачи по месяцам.
// Личное (врачи, суммы) в код не попадает: его вписывают в приложении, см. myTasks и money в storage.
import { get } from './storage.js';

export const YEAR = 2027;

export const SPHERES = [
  { id: 'health', icon: '🩺', name: 'Здоровье и тело', text: 'Зал 2 раза в неделю + 1 раз йога или прогулка, экологичное снижение веса, жир → мышцы. Врачей и анализы добавь в план по месяцам.' },
  { id: 'care', icon: '💅', name: 'Ухоженность и уверенность', text: 'Уход, маникюр, капсульный гардероб, дневник побед.' },
  { id: 'art', icon: '🎨', name: 'Рисование', text: 'Скетч 15–20 мин в день. Тема месяца → 3–5 лучших → 1 чистовик → макет для печати → пост.' },
  { id: 'print', icon: '🖨️', name: 'Печать и магазин', text: 'С нуля: CMYK, вылеты, форматы, Affinity/Illustrator, бумага, самоклейка, виды печати, препресс. Пробная печать в июле, коллекция в октябре, продажи в ноябре. Мини-типография — в 2028.' },
  { id: 'figma', icon: '🧩', name: 'Figma', text: 'Одна тема в месяц, начиная с Auto Layout: от основ к компонентам, переменным, прототипам и своему UI-киту.' },
  { id: 'work', icon: '💼', name: 'Фриланс (Upwork)', text: 'Ниши: ИИ-видеореклама и креативы, презентации/pitch decks. январь — профиль Upwork; Q1 — 6–8 кейсов и Behance; май — 5–10 откликов в неделю; лето — первые заказы и отзывы; осень — поднять ставку.' },
  { id: 'lang', icon: '🗣️', name: 'Языки', text: 'Английский 20 мин в день, казахский 10–15 мин в день + разговорная практика раз в неделю.' },
  { id: 'fun', icon: '🎟️', name: 'Впечатления', text: 'Музей, лекция, мастер-класс по рисованию, выставка — из бюджета на материалы.' }
];

export const sphereById = (id) => SPHERES.find((s) => s.id === id);

// Темы скетча по дням недели (0 — воскресенье).
export const SKETCH = ['Отдых', 'Формы', 'Цвет', 'Персонажи', 'Натура', 'Копия художника', 'Для магазина'];

// Ежедневные привычки на главном экране.
export const HABITS = [
  { id: 'sketch', icon: '🎨', text: (d) => `Скетч 15–20 мин · ${SKETCH[d.getDay()].toLowerCase()}`, skip: (d) => d.getDay() === 0 },
  { id: 'en', icon: '🇬🇧', text: () => 'Английский 20 мин' },
  { id: 'kz', icon: '🇰🇿', text: () => 'Казахский 10–15 мин' },
  { id: 'care', icon: '🧴', text: () => 'Уход за собой' },
  { id: 'reel', icon: '📲', text: () => 'Выложить моушен-ролик в Instagram и TikTok', skip: (d) => ![1, 3, 5].includes(d.getDay()) }
];

// Цели недели: считаются по отметкам дней с понедельника.
export const WEEKLY = [
  { id: 'train', icon: '🏋️‍♀️', text: 'Зал', need: 2 },
  { id: 'yoga', icon: '🧘‍♀️', text: 'Йога или прогулка', need: 1 },
  { id: 'talk', icon: '💬', text: 'Разговорная практика (казахский)', need: 1 },
  { id: 'reels', icon: '🎬', text: 'Рабочий день: 3 моушен-ролика для Instagram', need: 1 }
];

// Каждый месяц: тема рисования по шагам и тема Figma.
const ART_STEPS = [
  ['art-theme', 'Выбрать тему месяца для скетчей'],
  ['art-best', 'Отобрать 3–5 лучших скетчей'],
  ['art-final', 'Сделать 1 чистовик'],
  ['art-print', 'Сверстать макет для печати'],
  ['art-post', 'Опубликовать пост']
];

const FIGMA_TOPICS = {
  1: 'Auto Layout: основы — направление, отступы, gap, hug / fill / fixed',
  2: 'Auto Layout: продвинутое — wrap, min/max, absolute position, вложенные фреймы',
  3: 'Constraints и адаптивные макеты',
  4: 'Компоненты и варианты',
  5: 'Свойства компонентов: text, boolean, instance swap',
  6: 'Variables и режимы (светлая / тёмная тема)',
  7: 'Стили и мини дизайн-система',
  8: 'Прототипы и Smart Animate',
  9: 'Интерактивные компоненты',
  10: 'Dev Mode и передача макетов разработчику',
  11: 'Плагины и ускорение работы',
  12: 'Повторение: собрать свой UI-кит'
};

const PRINT_TOPICS = {
  1: 'Печать: CMYK и цветовые профили',
  2: 'Печать: вылеты и форматы',
  3: 'Печать: Affinity / Illustrator для препресса',
  4: 'Печать: виды бумаги',
  5: 'Печать: самоклейка и стикеры',
  6: 'Печать: виды печати и препресс'
};

// badge — веха года: попадает на полку, когда задача отмечена.
const MONTH_TASKS = {
  1: [
    ['h-before', 'health', 'Замеры и фото «до»', '📸'],
    ['f-gaps', 'figma', 'Figma: составить список остальных пробелов'],
    ['w-upwork', 'work', 'Профиль Upwork', '🧑‍💻'],
    ['w-case-1', 'work', 'Кейсы на английском: 1–2 готовы']
  ],
  2: [
    ['w-case-2', 'work', 'Кейсы: всего 3–5 готово, добавить в профиль Upwork']
  ],
  3: [
    ['w-case-3', 'work', 'Кейсы: 6–8 готово', '📁'],
    ['w-behance', 'work', 'Профиль Behance', '🅱️'],
    ['c-wardrobe', 'care', 'Разобрать гардероб и составить капсулу', '👗'],
    ['e-museum', 'fun', 'Сходить в музей', '🏛️']
  ],
  5: [
    ['w-apply', 'work', 'Начать отклики: 5–10 в неделю', '📨'],
    ['e-lecture', 'fun', 'Сходить на лекцию', '🎤']
  ],
  6: [
    ['w-first', 'work', 'Первый заказ на Upwork', '🥇']
  ],
  7: [
    ['p-test', 'print', 'Пробная печать', '🖨️'],
    ['w-review', 'work', 'Первый отзыв', '⭐']
  ],
  8: [
    ['e-class', 'fun', 'Мастер-класс по рисованию', '🖌️']
  ],
  9: [
    ['w-rate', 'work', 'Поднять ставку', '📈']
  ],
  10: [
    ['p-collection', 'print', 'Первая коллекция', '🗂️']
  ],
  11: [
    ['p-sales', 'print', 'Запуск продаж', '🛍️'],
    ['e-expo', 'fun', 'Лекция или выставка', '🖼️']
  ],
  12: [
    ['y-review', 'care', 'Итоги года и план на 2028', '🎆']
  ]
};

// Свои задачи (врачи, деньги, личное) вписываются в приложении и живут только в localStorage:
// myTasks: [{ id, m (0 — без срока), sphere, text, badge }]
const mine = (m) => (get('myTasks') || []).filter((t) => t.m === m).map((t) => ({ ...t, mine: true }));

// Без срока.
export const someday = () => mine(0);

export function monthTasks(m) {
  const list = [...mine(m), ...(MONTH_TASKS[m] || []).map(([id, sphere, text, badge]) => ({ id, sphere, text, badge }))];
  list.push({ id: `f-topic-${m}`, sphere: 'figma', text: `Figma: ${FIGMA_TOPICS[m]}` });
  if (PRINT_TOPICS[m]) list.push({ id: `p-learn-${m}`, sphere: 'print', text: PRINT_TOPICS[m] });
  ART_STEPS.forEach(([id, text]) => list.push({ id: `${id}-${m}`, sphere: 'art', text }));
  list.push({ id: `c-nails-${m}`, sphere: 'care', text: 'Маникюр' });
  return list;
}

// Вехи года для полки.
export const milestones = () => [
  ...(get('myTasks') || []).filter((t) => t.badge).map((t) => ({ ...t, month: t.m })),
  ...Object.entries(MONTH_TASKS).flatMap(([m, list]) =>
    list.filter((t) => t[3]).map(([id, sphere, text, badge]) => ({ id, sphere, text, badge, month: Number(m) })))
].sort((a, b) => (a.month || 13) - (b.month || 13));
