// Прогресс игрока: локальное хранилище как основной источник и запасной вариант,
// облако Яндекс Игр подмешивается поверх при наличии авторизации.

export type Progress = {
  /** первый непройденный уровень (1-based) */
  level: number;
  /** звёзды по уровням, ключ — номер уровня */
  stars: Record<number, number>;
  /** лучшее время прохождения уровня, мс */
  bestTime: Record<number, number>;
  /** сколько уровней пройдено за всё время */
  solved: number;
};

export const PROGRESS_KEY = 'probka.progress.v1';
export const MAX_STARS = 3;

export function emptyProgress(): Progress {
  return { level: 1, stars: {}, bestTime: {}, solved: 0 };
}

function clampInt(value: unknown, min: number, max: number): number | null {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.min(max, Math.max(min, Math.round(num)));
}

/** Приводим любые внешние данные (localStorage, облако) к безопасному виду. */
export function sanitizeProgress(raw: unknown): Progress {
  const base = emptyProgress();
  if (!raw || typeof raw !== 'object') return base;
  const source = raw as Record<string, unknown>;

  const level = clampInt(source.level, 1, 9999);
  const solved = clampInt(source.solved, 0, 9999);
  if (level !== null) base.level = level;
  if (solved !== null) base.solved = solved;

  const stars = source.stars;
  if (stars && typeof stars === 'object') {
    for (const [key, value] of Object.entries(stars as Record<string, unknown>)) {
      const index = clampInt(key, 1, 9999);
      const raw = typeof value === 'number' ? value : Number(value);
      if (index === null || !Number.isFinite(raw) || raw < 1) continue;
      base.stars[index] = Math.min(MAX_STARS, Math.max(1, Math.round(raw)));
    }
  }

  const bestTime = source.bestTime;
  if (bestTime && typeof bestTime === 'object') {
    for (const [key, value] of Object.entries(bestTime as Record<string, unknown>)) {
      const index = clampInt(key, 1, 9999);
      const time = clampInt(value, 1000, 3_600_000);
      if (index !== null && time !== null) base.bestTime[index] = time;
    }
  }

  return base;
}

/** Победа на уровне: открываем следующий, запоминаем лучшие звёзды и время. */
export function applyWin(progress: Progress, level: number, stars: number, timeMs: number): Progress {
  const next: Progress = {
    level: Math.max(progress.level, level + 1),
    stars: { ...progress.stars },
    bestTime: { ...progress.bestTime },
    solved: progress.solved + 1,
  };
  next.stars[level] = Math.max(next.stars[level] ?? 0, Math.min(MAX_STARS, Math.max(1, stars)));
  const time = Math.max(1000, Math.round(timeMs));
  const previous = next.bestTime[level];
  next.bestTime[level] = previous ? Math.min(previous, time) : time;
  return next;
}

/** Берём максимум из локального и облачного прогресса — игрок не теряет уровни при смене устройства. */
export function mergeProgress(local: Progress, cloud: Progress): Progress {
  const merged: Progress = {
    level: Math.max(local.level, cloud.level),
    stars: { ...cloud.stars, ...local.stars },
    bestTime: { ...cloud.bestTime, ...local.bestTime },
    solved: Math.max(local.solved, cloud.solved),
  };
  for (const [key, value] of Object.entries(cloud.stars)) {
    const level = Number(key);
    merged.stars[level] = Math.max(merged.stars[level] ?? 0, value);
  }
  for (const [key, value] of Object.entries(cloud.bestTime)) {
    const level = Number(key);
    const own = merged.bestTime[level];
    merged.bestTime[level] = own ? Math.min(own, value) : value;
  }
  return merged;
}

export function totalStars(progress: Progress): number {
  return Object.values(progress.stars).reduce((sum, value) => sum + value, 0);
}

export function starsOf(progress: Progress, level: number): number {
  return progress.stars[level] ?? 0;
}

function storage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function loadLocalProgress(): Progress {
  const store = storage();
  if (!store) return emptyProgress();
  try {
    const raw = store.getItem(PROGRESS_KEY);
    if (!raw) return emptyProgress();
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return emptyProgress();
  }
}

export function saveLocalProgress(progress: Progress): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // приватный режим или переполнение — прогресс останется только в памяти
  }
}
