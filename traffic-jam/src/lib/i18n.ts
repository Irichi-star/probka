// Локализация интерфейса. Язык определяется автоматически через SDK Яндекс Игр
// (ysdk.environment.i18n.lang) — требование 2.14 — и дублируется navigator.language,
// когда SDK недоступен (локальная разработка, GitHub Pages).
//
// Словарь хранит пары «русский / английский». Неподдерживаемые языки сводятся к
// английскому; при отсутствии среды (SSR-рендер, тесты) язык по умолчанию русский.

import { useSyncExternalStore } from 'react';
import type { Car, Dir } from './board';

export type Lang = 'ru' | 'en';

type Row = { ru: string; en: string };

const COLOR_NAMES: Record<Lang, string[]> = {
  ru: ['красная', 'синяя', 'жёлтая', 'зелёная', 'фиолетовая', 'оранжевая'],
  en: ['red', 'blue', 'yellow', 'green', 'purple', 'orange'],
};

const DIR_NAMES: Record<Lang, Record<Dir, string>> = {
  ru: { right: 'вправо', left: 'влево', up: 'вверх', down: 'вниз' },
  en: { right: 'right', left: 'left', up: 'up', down: 'down' },
};

const dict: Record<string, Row> = {
  'game.title': { ru: 'ПРОБКА — головоломка с машинами', en: 'PROBKA — traffic puzzle' },

  'menu.badge': { ru: 'головоломка', en: 'puzzle' },
  'menu.lead': {
    ru: 'Разгрузите площадку: машина уезжает только тогда, когда путь до края свободен.',
    en: 'Clear the lot: a car leaves only when its path to the edge is free.',
  },
  'menu.start': { ru: 'Начать', en: 'Start' },
  'menu.continue': { ru: 'Продолжить · уровень {n}', en: 'Continue · level {n}' },
  'stat.level': { ru: 'уровень', en: 'level' },
  'stat.stars': { ru: 'звёзд', en: 'stars' },
  'stat.solved': { ru: 'пройдено', en: 'solved' },
  'menu.levelsTitle': { ru: 'Уровни', en: 'Levels' },
  'menu.levelAria': { ru: 'Уровень {n}, звёзд: {s}', en: 'Level {n}, stars: {s}' },
  'menu.rulesToggle': { ru: 'Как играть', en: 'How to play' },
  'rules.1': {
    ru: 'Нажмите на машину — она поедет вперёд и уедет за край, если дорога свободна.',
    en: 'Tap a car — it moves forward and leaves the lot if the road is clear.',
  },
  'rules.2': {
    ru: 'Если на пути стоит другая машина, она дрогнет и останется на месте.',
    en: 'If another car is in the way, it nudges and stays in place.',
  },
  'rules.3': {
    ru: 'Задача — освободить всю площадку, снимая машины в правильном порядке.',
    en: 'The goal is to clear the whole lot by removing cars in the right order.',
  },
  'rules.4': {
    ru: 'Звёзды: 3 — без промахов и подсказок, 2 — почти чисто, 1 — за прохождение.',
    en: 'Stars: 3 for no misses or hints, 2 for nearly clean, 1 for finishing.',
  },
  'rules.5': {
    ru: 'Кнопки сверху: отменить ход, подсказать доступные машины, начать заново.',
    en: 'Top buttons: undo a move, highlight movable cars, restart.',
  },
  'rules.6': {
    ru: 'Горячие клавиши на компьютере: R — заново, Z — отмена, H — подсказка, Esc — меню.',
    en: 'Desktop hotkeys: R — restart, Z — undo, H — hint, Esc — menu.',
  },
  'rules.7': {
    ru: 'Собирайте звёздочки на пути машин — за все звёздочки бонус к рейтингу.',
    en: 'Collect the stars on the cars’ path — collecting all gives a rating bonus.',
  },
  'menu.footer': {
    ru: 'Прогресс сохраняется автоматически и не требует входа в аккаунт.',
    en: 'Progress is saved automatically and doesn’t require sign-in.',
  },
  'menu.reset': { ru: 'Сбросить прогресс', en: 'Reset progress' },
  'menu.resetConfirm': {
    ru: 'Сбросить прогресс и начать с первого уровня?',
    en: 'Reset progress and start from level one?',
  },

  'hud.menu': { ru: 'В меню', en: 'Menu' },
  'hud.level': { ru: 'Уровень {n}', en: 'Level {n}' },
  'hud.sub': { ru: '{left} из {total} машин · {time}', en: '{left} of {total} cars · {time}' },
  'hud.undo': { ru: 'Отменить ход', en: 'Undo' },
  'hud.hint': { ru: 'Подсказка', en: 'Hint' },
  'hud.restart': { ru: 'Заново', en: 'Restart' },
  'hud.starsAria': { ru: 'Звёздочек собрано: {n} из {t}', en: 'Stars collected: {n} of {t}' },

  'tip.first': {
    ru: 'Нажмите на машину — она уедет, если путь до края свободен.',
    en: 'Tap a car — it leaves if its path to the edge is free.',
  },
  'tip.best': { ru: 'Лучший результат: {stars}', en: 'Best result: {stars}' },

  'overlay.title': { ru: 'Площадка свободна!', en: 'Lot is clear!' },
  'overlay.collected': { ru: 'Звёздочки: {n} из {t}', en: 'Stars: {n} of {t}' },
  'overlay.allStars': { ru: 'Все звёздочки собраны!', en: 'All stars collected!' },
  'overlay.starsAria': { ru: 'Звёзд: {n} из 3', en: 'Stars: {n} of 3' },
  'overlay.time': { ru: 'Время', en: 'Time' },
  'overlay.misses': { ru: 'Промахи', en: 'Misses' },
  'overlay.hints': { ru: 'Подсказки', en: 'Hints' },
  'overlay.next': { ru: 'Дальше', en: 'Next' },
  'overlay.restart': { ru: 'Заново', en: 'Restart' },
  'overlay.menu': { ru: 'В меню', en: 'Menu' },
};

function normalize(code?: string | null): Lang {
  const value = (code ?? '').toLowerCase();
  if (value.startsWith('ru')) return 'ru';
  if (value.startsWith('en')) return 'en';
  return 'en';
}

let currentLang: Lang =
  typeof navigator === 'undefined' ? 'ru' : normalize(navigator.language);

const listeners = new Set<() => void>();

export function resolveLang(code?: string | null): Lang {
  return normalize(code);
}

export function getLang(): Lang {
  return currentLang;
}

export function setLang(lang: Lang): void {
  if (lang === currentLang) return;
  currentLang = lang;
  listeners.forEach((listener) => listener());
}

function translate(lang: Lang, key: string): string {
  const row = dict[key];
  return row?.[lang] ?? row?.ru ?? key;
}

export function t(key: string): string {
  return translate(currentLang, key);
}

/** Замена {placeholder} в строке. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (text, [name, value]) => text.split(`{${name}}`).join(String(value)),
    template,
  );
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useI18n(): { lang: Lang; t: (key: string) => string } {
  const lang = useSyncExternalStore(subscribe, getLang, getLang);
  return { lang, t: (key: string) => translate(lang, key) };
}

export function carLabel(lang: Lang, car: Car): string {
  const color = COLOR_NAMES[lang][car.color % COLOR_NAMES[lang].length];
  const dir = DIR_NAMES[lang][car.dir];
  if (lang === 'ru') return `${color} машина, уезжает ${dir}`;
  return `${color} car, exits ${dir}`;
}
