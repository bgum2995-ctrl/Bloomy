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
  { id: 'work', icon: '💼', name: 'Фриланс (Upwork)', text: 'Ниши: ИИ-видеореклама и креативы, презентации/pitch decks. январь — профиль Upwork; февраль — кейсы 1–5; март — Behance и кейсы 6–8; апрель — тестовые отклики 2–3 в неделю; май–июнь — 5–10 откликов в неделю; лето — 3–5 отзывов; осень — поднять ставку.' },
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
  { id: 'reel', icon: '📲', text: () => 'Выложить моушен-ролик в Instagram и TikTok (на английском)', skip: (d) => ![1, 3, 5].includes(d.getDay()) }
];

// Цели недели: считаются по отметкам дней с понедельника.
export const WEEKLY = [
  { id: 'train', icon: '🏋️‍♀️', text: 'Зал', need: 2 },
  { id: 'yoga', icon: '🧘‍♀️', text: 'Йога или прогулка', need: 1 },
  { id: 'talk', icon: '💬', text: 'Разговорная практика (казахский)', need: 1 },
  { id: 'reels', icon: '🎬', text: 'Рабочий день: 3 моушен-ролика (текст и хэштеги на английском)', need: 1 }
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
    ['w-research', 'work', 'Upwork: изучить 20 вакансий в двух нишах, выписать ключевые слова'],
    ['w-reg', 'work', 'Upwork: регистрация, фото, верификация, категория Design & Creative'],
    ['w-upwork', 'work', 'Профиль Upwork: заголовок, описание на английском, 15 навыков, ставка', '🧑‍💻'],
    ['w-catalog', 'work', 'Upwork: 2 услуги в Project Catalog — AI video ad и Pitch deck'],
    ['s-bio', 'work', 'Instagram и TikTok: шапка на английском — кто я, AI video ads и pitch decks, ссылка на Upwork/Behance', '🌍'],
    ['s-pinned', 'work', 'Instagram и TikTok: закрепить 3 новых поста на английском с лучшими работами'],
    ['s-captions', 'work', 'Instagram: добавить английский текст в подписи старых постов (русский оставить ниже)']
  ],
  2: [
    ['w-case-v', 'work', 'Кейсы 1–2: видеореклама (кофейня 15 с, косметика A/B)'],
    ['w-case-d', 'work', 'Кейс 3: pitch deck стартапа, 12 слайдов'],
    ['w-case-c', 'work', 'Кейсы 4–5: креативы для Meta Ads, редизайн презентации «до / после»'],
    ['w-case-2', 'work', 'Загрузить кейсы в портфолио Upwork: задача, что сделала, результат']
  ],
  3: [
    ['w-behance', 'work', 'Профиль Behance: по проекту на кейс, обложки в одном стиле', '🅱️'],
    ['w-case-3', 'work', 'Кейсы 6–8: explainer для SaaS, видео для магазина, шаблон Google Slides', '📁'],
    ['w-intro', 'work', 'Upwork: ссылка на Behance и видео-визитка 60 с на английском'],
    ['c-wardrobe', 'care', 'Разобрать гардероб и составить капсулу', '👗'],
    ['e-museum', 'fun', 'Сходить в музей', '🏛️']
  ],
  4: [
    ['w-test', 'work', 'Тестовые отклики: 2–3 в неделю на свежие вакансии'],
    ['w-log', 'work', 'Завести таблицу откликов: вакансия, Connects, просмотр, ответ'],
    ['w-tpl', 'work', 'Шаблон отклика: 3 версии — видео, deck, креативы']
  ],
  5: [
    ['w-apply', 'work', 'Отклики: 5–10 в неделю, вечером (утро в США)', '📨'],
    ['w-ask', 'work', 'После каждого заказа просить отзыв и разрешение на портфолио'],
    ['e-lecture', 'fun', 'Сходить на лекцию', '🎤']
  ],
  6: [
    ['w-first', 'work', 'Первый заказ на Upwork', '🥇'],
    ['w-apply-6', 'work', 'Отклики: 5–10 в неделю, пересмотреть шаблон по таблице']
  ],
  7: [
    ['p-test', 'print', 'Пробная печать', '🖨️'],
    ['w-review', 'work', 'Первый отзыв', '⭐'],
    ['w-repeat', 'work', 'Предложить довольным клиентам следующую задачу']
  ],
  8: [
    ['e-class', 'fun', 'Мастер-класс по рисованию', '🖌️'],
    ['w-reviews', 'work', '3–5 отзывов 5★', '🌟'],
    ['w-swap', 'work', 'Заменить слабые кейсы на работы клиентов']
  ],
  9: [
    ['w-rate', 'work', 'Поднять ставку и цены пакетов', '📈'],
    ['w-filter', 'work', 'Откликаться только на вакансии с нормальным бюджетом']
  ],
  10: [
    ['p-collection', 'print', 'Первая коллекция', '🗂️'],
    ['w-title', 'work', 'Обновить заголовок профиля под самую прибыльную нишу']
  ],
  11: [
    ['p-sales', 'print', 'Запуск продаж', '🛍️'],
    ['w-rate-2', 'work', 'Поднять ставку ещё раз, если 5+ отзывов'],
    ['e-expo', 'fun', 'Лекция или выставка', '🖼️']
  ],
  12: [
    ['y-review', 'care', 'Итоги года и план на 2028', '🎆'],
    ['w-year', 'work', 'Итоги Upwork: отклики, интервью, заказы; выбрать нишу на 2028']
  ]
};

// Свои задачи (врачи, деньги, личное) вписываются в приложении и живут только в localStorage:
// myTasks: [{ id, m (0 — без срока), sphere, text, badge }]
const mine = (m) => (get('myTasks') || []).filter((t) => t.m === m).map((t) => ({ ...t, mine: true }));

// Без срока.
export const someday = () => mine(0);

// Подсказки к задачам: готовый текст, который можно скопировать.
const NOTES = {
  's-bio': 'Instagram (до 150 знаков):\nMotion designer 🎬 AI video ads & creatives · Pitch decks\nOpen for projects on Upwork ↓\n\nTikTok (до 80 знаков):\nAI video ads & motion · Pitch decks · Hire me on Upwork ↓'
};

export function monthTasks(m) {
  const list = [...mine(m), ...(MONTH_TASKS[m] || []).map(([id, sphere, text, badge]) => ({ id, sphere, text, badge, note: NOTES[id] }))];
  list.push({ id: `f-topic-${m}`, sphere: 'figma', text: `Figma: ${FIGMA_TOPICS[m]}` });
  if (PRINT_TOPICS[m]) list.push({ id: `p-learn-${m}`, sphere: 'print', text: PRINT_TOPICS[m] });
  ART_STEPS.forEach(([id, text]) => list.push({ id: `${id}-${m}`, sphere: 'art', text }));
  list.push({ id: `c-nails-${m}`, sphere: 'care', text: 'Маникюр' });
  if (m >= 4) list.push({ id: `w-behance-${m}`, sphere: 'work', text: 'Behance: 1 новый кейс (из заказа, кейса Upwork или лучшего ролика)' });
  return list;
}

// Вехи года для полки.
export const milestones = () => [
  ...(get('myTasks') || []).filter((t) => t.badge).map((t) => ({ ...t, month: t.m })),
  ...Object.entries(MONTH_TASKS).flatMap(([m, list]) =>
    list.filter((t) => t[3]).map(([id, sphere, text, badge]) => ({ id, sphere, text, badge, month: Number(m) })))
].sort((a, b) => (a.month || 13) - (b.month || 13));
