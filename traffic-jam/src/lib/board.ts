// Чистая логика головоломки «ПРОБКА»: типы, геометрия поля, ходы, генерация уровней.
// Файл намеренно самодостаточен (без импортов), чтобы логику можно было
// прогонять тестами напрямую в Node.

export type Dir = 'right' | 'left' | 'up' | 'down';

export type Car = {
  id: number;
  /** верхняя строка, которую занимает машина */
  row: number;
  /** левая колонка, которую занимает машина */
  col: number;
  /** длина в клетках: 2 или 3 */
  len: number;
  /** куда машина уезжает */
  dir: Dir;
  /** индекс палитры 0..5 */
  color: number;
};

export type Board = {
  cols: number;
  rows: number;
  cars: Car[];
  /** Собираемые звёздочки на поле. Опционально — в ручных досках из тестов отсутствуют. */
  stars?: StarPickup[];
};

export type StarPickup = {
  id: number;
  row: number;
  col: number;
};

export type Cell = { row: number; col: number };

export const BOARD_COLS = 6;
export const COLOR_COUNT = 6;
export const COLOR_NAMES = [
  'красная',
  'синяя',
  'жёлтая',
  'зелёная',
  'фиолетовая',
  'оранжевая',
] as const;
export const DIR_NAMES: Record<Dir, string> = {
  right: 'вправо',
  left: 'влево',
  up: 'вверх',
  down: 'вниз',
};

export function keyOf(row: number, col: number): number {
  return row * 100 + col;
}

export function isHorizontal(car: Car): boolean {
  return car.dir === 'right' || car.dir === 'left';
}

export function cellsOf(car: Car): Cell[] {
  const cells: Cell[] = [];
  const horizontal = isHorizontal(car);
  for (let i = 0; i < car.len; i += 1) {
    cells.push(horizontal ? { row: car.row, col: car.col + i } : { row: car.row + i, col: car.col });
  }
  return cells;
}

export function occupancy(board: Board): Set<number> {
  const taken = new Set<number>();
  for (const car of board.cars) {
    for (const cell of cellsOf(car)) taken.add(keyOf(cell.row, cell.col));
  }
  return taken;
}

/** Клетки между машиной и краем поля — по ним она и уезжает. */
export function pathOf(board: Board, car: Car): Cell[] {
  const cells: Cell[] = [];
  if (car.dir === 'right') {
    for (let col = car.col + car.len; col < board.cols; col += 1) cells.push({ row: car.row, col });
  } else if (car.dir === 'left') {
    for (let col = car.col - 1; col >= 0; col -= 1) cells.push({ row: car.row, col });
  } else if (car.dir === 'down') {
    for (let row = car.row + car.len; row < board.rows; row += 1) cells.push({ row, col: car.col });
  } else {
    for (let row = car.row - 1; row >= 0; row -= 1) cells.push({ row, col: car.col });
  }
  return cells;
}

export function movableCars(board: Board): Car[] {
  const taken = occupancy(board);
  return board.cars.filter((car) =>
    pathOf(board, car).every((cell) => !taken.has(keyOf(cell.row, cell.col))),
  );
}

export function canMove(board: Board, carId: number): boolean {
  const car = board.cars.find((item) => item.id === carId);
  if (!car) return false;
  const taken = occupancy(board);
  return pathOf(board, car).every((cell) => !taken.has(keyOf(cell.row, cell.col)));
}

export function applyMove(board: Board, carId: number): Board {
  return { ...board, cars: board.cars.filter((car) => car.id !== carId) };
}

export function undoMove(board: Board, car: Car): Board {
  const cars = [...board.cars, car].sort((a, b) => a.id - b.id);
  return { ...board, cars };
}

export function isSolved(board: Board): boolean {
  return board.cars.length === 0;
}

/** На сколько процентов своей длины сдвинуть машину, чтобы она ушла за край. */
export function exitShiftPct(board: Board, car: Car): number {
  if (car.dir === 'right') return ((board.cols - car.col) / car.len) * 100 + 8;
  if (car.dir === 'left') return -((car.col + 1) / car.len) * 100 - 8;
  if (car.dir === 'down') return ((board.rows - car.row) / car.len) * 100 + 8;
  return -((car.row + 1) / car.len) * 100 - 8;
}

/**
 * Порядок разгрузки «жадным» обходом.
 * Убирать любую доступную машину всегда безопасно: путь другим она не перекрывает,
 * поэтому на решаемой доске обход не может застрять.
 */
export function solveOrder(board: Board): number[] | null {
  let current = board;
  const order: number[] = [];
  while (current.cars.length > 0) {
    const movable = movableCars(current);
    if (movable.length === 0) return null;
    order.push(movable[0].id);
    current = applyMove(current, movable[0].id);
  }
  return order;
}
export type LevelConfig = {
  rows: number;
  cars: number;
  dirs: Dir[];
  longChance: number;
};

/** Кривая сложности: поле растёт по высоте, машин больше, появляются вертикали. */
export function levelConfig(level: number): LevelConfig {
  const lv = Math.max(1, Math.floor(level));
  const rows = Math.min(9, 6 + Math.floor((lv - 1) / 4));
  const cars = Math.min(16, 4 + Math.floor(lv * 0.8));
  const dirs: Dir[] = lv < 4 ? ['right'] : lv < 8 ? ['right', 'left'] : ['right', 'left', 'down', 'up'];
  const longChance = lv < 6 ? 0 : Math.min(0.35, (lv - 5) * 0.05);
  return { rows, cars, dirs, longChance };
}

/** Детерминированный ГПСЧ (mulberry32): один и тот же уровень — одна и та же доска. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(level: number, salt: number): number {
  let h = Math.imul(level + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Ставим машину в такую позицию, где её путь до края свободен прямо сейчас.
 * Если строить доску в этом порядке, то разгрузка в обратном порядке гарантированно
 * возможна: любая более поздняя машина уже убрана, а более ранние не мешали при постановке.
 * Именно так и появляются «блокировки», из которых состоит головоломка.
 */
function placeCar(
  board: Board,
  dirs: Dir[],
  len: number,
  rand: () => number,
  id: number,
): Car | null {
  const taken = occupancy(board);
  const spots: Array<{ row: number; col: number; dir: Dir }> = [];

  for (const dir of dirs) {
    for (let row = 0; row < board.rows; row += 1) {
      for (let col = 0; col < board.cols; col += 1) {
        const probe: Car = { id, row, col, len, dir, color: 0 };
        const cells = cellsOf(probe);
        const inside = cells.every(
          (cell) => cell.row >= 0 && cell.row < board.rows && cell.col >= 0 && cell.col < board.cols,
        );
        if (!inside) continue;
        if (cells.some((cell) => taken.has(keyOf(cell.row, cell.col)))) continue;
        if (!pathOf(board, probe).every((cell) => !taken.has(keyOf(cell.row, cell.col)))) continue;
        spots.push({ row, col, dir });
      }
    }
  }

  if (spots.length === 0) return null;
  const spot = spots[Math.floor(rand() * spots.length)];
  return {
    id,
    row: spot.row,
    col: spot.col,
    len,
    dir: spot.dir,
    color: Math.floor(rand() * COLOR_COUNT),
  };
}

function placeStars(board: Board, rand: () => number): void {
  const taken = occupancy(board);
  const onPath = new Set<number>();
  for (const car of board.cars) {
    for (const cell of pathOf(board, car)) onPath.add(keyOf(cell.row, cell.col));
  }
  const candidates: Cell[] = [];
  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      const key = keyOf(row, col);
      if (!taken.has(key) && onPath.has(key)) candidates.push({ row, col });
    }
  }
  const count = Math.min(candidates.length, Math.min(4, Math.max(1, Math.floor(board.cars.length / 4))));
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  board.stars = candidates.slice(0, count).map((cell, i) => ({ id: i + 1, row: cell.row, col: cell.col }));
}

function buildLevel(level: number, salt: number): Board {
  const cfg = levelConfig(level);
  const rand = mulberry32(hashSeed(level, salt));
  const board: Board = { cols: BOARD_COLS, rows: cfg.rows, cars: [], stars: [] };
  let misses = 0;

  while (board.cars.length < cfg.cars && misses < 240) {
    const len = rand() < cfg.longChance ? 3 : 2;
    const car = placeCar(board, cfg.dirs, len, rand, board.cars.length + 1);
    if (car) {
      board.cars.push(car);
      misses = 0;
    } else {
      misses += 1;
    }
  }

  placeStars(board, rand);

  return board;
}

/** Уровень по номеру. Всегда решаемый и всегда одинаковый для всех игроков. */
export function generateLevel(level: number, seed = 0): Board {
  const cfg = levelConfig(level);
  let best = buildLevel(level, seed);
  if (best.cars.length >= cfg.cars) return best;

  for (let attempt = 1; attempt <= 12; attempt += 1) {
    const candidate = buildLevel(level, seed + attempt * 7919);
    if (candidate.cars.length > best.cars.length) best = candidate;
    if (best.cars.length >= cfg.cars) break;
  }

  return best;
}

/** 3 звезды — без промахов и подсказок, 2 — почти чисто, иначе 1. */
export function starsFor(blocked: number, hints: number, collectedAll = false): number {
  let stars = blocked === 0 && hints === 0 ? 3 : blocked <= 2 && hints <= 1 ? 2 : 1;
  if (collectedAll) stars = Math.min(3, stars + 1);
  return stars;
}

/** Звёздочки, которые машина соберёт, проезжая по своему пути до края. */
export function pathStars(board: Board, car: Car): StarPickup[] {
  const stars = board.stars ?? [];
  const path = pathOf(board, car);
  return stars.filter((star) => path.some((cell) => cell.row === star.row && cell.col === star.col));
}

export function carLabel(car: Car): string {
  const color = COLOR_NAMES[car.color % COLOR_NAMES.length];
  return `${color} машина, уезжает ${DIR_NAMES[car.dir]}`;
}

