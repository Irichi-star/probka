// Тесты чистой логики «ПРОБКИ». Запуск: npm test (Node 26 исполняет TypeScript напрямую).

import {
  BOARD_COLS,
  applyMove,
  canMove,
  carLabel,
  cellsOf,
  exitShiftPct,
  generateLevel,
  isSolved,
  keyOf,
  levelConfig,
  movableCars,
  occupancy,
  pathStars,
  solveOrder,
  starsFor,
  undoMove,
  type Board,
  type Car,
} from '../src/lib/board.ts';
import {
  applyWin,
  emptyProgress,
  mergeProgress,
  sanitizeProgress,
  totalStars,
} from '../src/lib/progress.ts';
import { AD_COOLDOWN_MS, AD_FIRST_DELAY_MS, shouldShowInterstitial } from '../src/lib/ads.ts';

let passed = 0;
const failures: string[] = [];

function check(name: string, condition: boolean, details = ''): void {
  if (condition) {
    passed += 1;
    return;
  }
  failures.push(`${name}${details ? ` | ${details}` : ''}`);
  console.log(`FAIL ${name}${details ? ` | ${details}` : ''}`);
}

function equal<T>(name: string, actual: T, expected: T): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  check(name, ok, ok ? '' : `actual=${JSON.stringify(actual)} expected=${JSON.stringify(expected)}`);
}

function car(id: number, row: number, col: number, len: number, dir: Car['dir']): Car {
  return { id, row, col, len, dir, color: id % 6 };
}

function boardOf(rows: number, cols: number, cars: Car[]): Board {
  return { rows, cols, cars };
}

/** Проверяем, что доска без пересечений и в границах поля. */
function validateBoard(board: Board): string | null {
  const taken = new Set<number>();
  for (const item of board.cars) {
    if (item.len !== 2 && item.len !== 3) return `неверная длина ${item.len}`;
    for (const cell of cellsOf(item)) {
      if (cell.row < 0 || cell.row >= board.rows) return `выход за границы по строке ${cell.row}`;
      if (cell.col < 0 || cell.col >= board.cols) return `выход за границы по колонке ${cell.col}`;
      const key = keyOf(cell.row, cell.col);
      if (taken.has(key)) return `пересечение в клетке ${cell.row}:${cell.col}`;
      taken.add(key);
    }
  }
  return null;
}

/* ---------- генерация уровней ---------- */

const LEVELS = 300;
let minCars = Infinity;
let maxCars = 0;
let unsolvable = 0;
let invalidBoards = 0;

for (let level = 1; level <= LEVELS; level += 1) {
  const board = generateLevel(level);
  const problem = validateBoard(board);
  if (problem) {
    invalidBoards += 1;
    if (invalidBoards === 1) console.log(`  уровень ${level}: ${problem}`);
  }
  if (solveOrder(board) === null) {
    unsolvable += 1;
    if (unsolvable === 1) console.log(`  уровень ${level}: нет порядка разгрузки`);
  }
  minCars = Math.min(minCars, board.cars.length);
  maxCars = Math.max(maxCars, board.cars.length);

  const cfg = levelConfig(level);
  if (board.cars.length > cfg.cars) {
    check(`уровень ${level}: машин не больше конфига`, false, `${board.cars.length} > ${cfg.cars}`);
  }
  if (board.rows !== cfg.rows || board.cols !== BOARD_COLS) {
    check(`уровень ${level}: размер поля по конфигу`, false, `${board.cols}x${board.rows}`);
  }
}

check('все 300 уровней без пересечений и в границах', invalidBoards === 0, `проблемных=${invalidBoards}`);
check('все 300 уровней решаемы', unsolvable === 0, `нерешаемых=${unsolvable}`);
check('на каждом уровне есть машины', minCars >= 3, `минимум=${minCars}`);
check('машин не больше 16', maxCars <= 16, `максимум=${maxCars}`);

const firstBoard = generateLevel(1);
equal('первый уровень — только машины вправо', [...new Set(firstBoard.cars.map((item) => item.dir))], ['right']);
check('первый уровень простой', firstBoard.cars.length <= 6, `машин=${firstBoard.cars.length}`);

const cfgLate = levelConfig(20);
equal('на 20-м уровне все направления', cfgLate.dirs.length, 4);
check('поле растёт до 9 строк', levelConfig(40).rows === 9, `rows=${levelConfig(40).rows}`);

/* ---------- детерминизм ---------- */

const a = generateLevel(12);
const b = generateLevel(12);
equal('уровень 12 одинаков при повторной генерации', JSON.stringify(a), JSON.stringify(b));

const c = generateLevel(12, 999);
check('другой seed даёт другую раскладку', JSON.stringify(a) !== JSON.stringify(c));

const uniqueBoards = new Set<string>();
for (let level = 1; level <= 50; level += 1) uniqueBoards.add(JSON.stringify(generateLevel(level)));
check('50 уровней — 50 разных досок', uniqueBoards.size === 50, `уникальных=${uniqueBoards.size}`);

/* ---------- ходы ---------- */

const freeRight = boardOf(3, 6, [car(1, 1, 0, 2, 'right')]);
check('свободный путь: машина едет', canMove(freeRight, 1));
check('свободный путь: машина доступна', movableCars(freeRight).length === 1);

const blockedRight = boardOf(3, 6, [car(1, 1, 0, 2, 'right'), car(2, 1, 4, 2, 'right')]);
check('путь занят: первая машина стоит', !canMove(blockedRight, 1));
check('путь занят: вторая машина едет', canMove(blockedRight, 2));
const afterBlocker = applyMove(blockedRight, 2);
check('после ухода блокирующей первая освободилась', canMove(afterBlocker, 1));

const vertical = boardOf(6, 6, [car(1, 1, 2, 2, 'down'), car(2, 4, 2, 2, 'down')]);
check('вертикаль: верхняя заблокирована', !canMove(vertical, 1));
check('вертикаль: нижняя свободна', canMove(vertical, 2));

const leftEdge = boardOf(3, 6, [car(1, 2, 0, 2, 'left')]);
check('машина влево у края уезжает', canMove(leftEdge, 1));

const headOn = boardOf(1, 6, [car(1, 0, 0, 2, 'right'), car(2, 0, 3, 2, 'left')]);
check('тупиковая доска: ходов нет', movableCars(headOn).length === 0);
check('тупиковая доска не решается', solveOrder(headOn) === null);

const emptyBoard = boardOf(2, 6, []);
check('неизвестная машина не двигается', !canMove(emptyBoard, 42));

/* ---------- отмена хода ---------- */

const undoBase = boardOf(4, 6, [car(1, 0, 0, 2, 'right'), car(2, 2, 1, 2, 'right')]);
const movedBoard = applyMove(undoBase, 1);
check('после хода машина исчезла', movedBoard.cars.length === 1);
const restored = undoMove(movedBoard, undoBase.cars[0]);
equal('отмена восстанавливает доску', restored, undoBase);

const solvedBoard = applyMove(applyMove(undoBase, 1), 2);
check('пустая площадка считается решённой', isSolved(solvedBoard));
check('исходная площадка не решена', !isSolved(undoBase));
equal('занятых клеток на исходной доске', occupancy(undoBase).size, 4);

/* ---------- анимация выезда ---------- */

const emptyGrid = boardOf(6, 6, []);
check(
  'сдвиг вправо положительный и достаточный',
  exitShiftPct(emptyGrid, car(1, 0, 0, 2, 'right')) >= 300,
  `${exitShiftPct(emptyGrid, car(1, 0, 0, 2, 'right'))}`,
);
check('сдвиг влево отрицательный', exitShiftPct(emptyGrid, car(1, 2, 3, 2, 'left')) < 0);
check('сдвиг вниз положительный', exitShiftPct(emptyGrid, car(1, 0, 1, 2, 'down')) > 0);
check('сдвиг вверх отрицательный', exitShiftPct(emptyGrid, car(1, 2, 1, 2, 'up')) < 0);
equal('подпись машины', carLabel(car(1, 0, 0, 2, 'right')), 'синяя машина, уезжает вправо');

/* ---------- звёзды ---------- */

equal('3 звезды без промахов и подсказок', starsFor(0, 0), 3);
equal('подсказка снижает до 2 звёзд', starsFor(0, 1), 2);
equal('2 звезды за два промаха и подсказку', starsFor(2, 1), 2);
equal('1 звезда за три промаха', starsFor(3, 0), 1);
equal('1 звезда за много подсказок', starsFor(0, 3), 1);
equal('бонус за все звёздочки не превышает 3', starsFor(0, 0, true), 3);
equal('сбор всех звёздочек поднимает 2 до 3', starsFor(2, 1, true), 3);
equal('сбор всех звёздочек поднимает 1 до 2', starsFor(3, 0, true), 2);

const starBoard = generateLevel(3);
const starTaken = occupancy(starBoard);
check('звёздочки есть на поле', (starBoard.stars ?? []).length >= 1, `звёздочек=${(starBoard.stars ?? []).length}`);
check(
  'звёздочки не стоят на машинах',
  (starBoard.stars ?? []).every((star) => !starTaken.has(keyOf(star.row, star.col))),
);
check(
  'каждую звёздочку можно собрать',
  (starBoard.stars ?? []).every((star) =>
    starBoard.cars.some((item) => pathStars(starBoard, item).some((picked) => picked.id === star.id)),
  ),
);

/* ---------- прогресс ---------- */

const fresh = emptyProgress();
equal('пустой прогресс начинается с 1 уровня', fresh.level, 1);
equal('пустой прогресс без звёзд', totalStars(fresh), 0);

const won1 = applyWin(fresh, 1, 3, 12_400);
equal('победа открывает следующий уровень', won1.level, 2);
equal('звёзды записались', won1.stars[1], 3);
equal('время записалось', won1.bestTime[1], 12_400);
equal('счётчик пройденных вырос', won1.solved, 1);

const won1again = applyWin(won1, 1, 1, 9_000);
equal('слабый результат не понижает звёзды', won1again.stars[1], 3);
equal('лучшее время обновилось', won1again.bestTime[1], 9_000);
equal('уровень не откатывается', won1again.level, 2);
equal('пройдено посчитано дважды', won1again.solved, 2);

const jumped = applyWin(fresh, 7, 2, 30_000);
equal('перескок по уровням открывает 8-й', jumped.level, 8);

const dirty = sanitizeProgress({
  level: -5,
  stars: { 1: 99, 2: '2', bad: 3, 4: 0 },
  bestTime: { 1: 500, 2: 'abc' },
  solved: '3',
});
equal('мусор в level обрезан', dirty.level, 1);
equal('мусор в звёздах обрезан', dirty.stars[1], 3);
equal('строка в звёздах приведена к числу', dirty.stars[2], 2);
equal('нулевые звёзды не сохраняются', dirty.stars[4], undefined);
equal('нечисловое время отброшено', dirty.bestTime[2], undefined);
equal('слишком маленькое время поднято до минимума', dirty.bestTime[1], 1000);
equal('solved приводится к числу', dirty.solved, 3);
check('мусор не роняет парсер', sanitizeProgress(null).level === 1 && sanitizeProgress('x').level === 1);

const cloud = applyWin(emptyProgress(), 5, 2, 20_000);
const local = applyWin(emptyProgress(), 3, 3, 15_000);
const merged = mergeProgress(local, cloud);
equal('слияние берёт максимальный уровень', merged.level, 6);
equal('слияние сохраняет звёзды обеих сторон', [merged.stars[3], merged.stars[5]], [3, 2]);
equal('слияние сохраняет лучшее время', merged.bestTime[3], 15_000);
equal('сумма звёзд после слияния', totalStars(merged), 5);

/* ---------- реклама ---------- */

const sessionStart = 1_000_000;
const base = { sessionStartedAt: sessionStart, lastAdAt: 0 };

check(
  'реклама после 3-го уровня через 2 минуты',
  shouldShowInterstitial({ ...base, level: 3, now: sessionStart + AD_FIRST_DELAY_MS + 30_000 }),
);
check(
  'нет рекламы в начале сессии',
  !shouldShowInterstitial({ ...base, level: 3, now: sessionStart + 30_000 }),
);
check(
  'нет рекламы на 4-м уровне',
  !shouldShowInterstitial({ ...base, level: 4, now: sessionStart + 300_000 }),
);
check(
  'нет рекламы чаще раза в минуту',
  !shouldShowInterstitial({
    level: 3,
    now: sessionStart + 200_000,
    sessionStartedAt: sessionStart,
    lastAdAt: sessionStart + 200_000 - (AD_COOLDOWN_MS - 5_000),
  }),
);
check(
  'реклама снова доступна после кулдауна',
  shouldShowInterstitial({
    level: 6,
    now: sessionStart + 400_000,
    sessionStartedAt: sessionStart,
    lastAdAt: sessionStart + 400_000 - AD_COOLDOWN_MS - 1_000,
  }),
);

/* ---------- итог ---------- */

console.log(`\nПроверок: ${passed + failures.length}, пройдено: ${passed}`);
console.log(`FAILURES=${failures.length} WARNINGS=0`);
if (failures.length > 0) {
  const host = globalThis as { process?: { exitCode?: number } };
  if (host.process) host.process.exitCode = 1;
}
