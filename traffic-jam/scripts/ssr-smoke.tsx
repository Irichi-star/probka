// Смоук-тест рендера: собирается через `vite build --ssr` и запускается в Node.
// Ловит падения на уровне JSX/импортов, которые не видны в тестах чистой логики.

import { renderToString } from 'react-dom/server';
import GameScreen from '../src/components/GameScreen';
import MenuScreen from '../src/components/MenuScreen';
import { generateLevel } from '../src/lib/board';
import { emptyProgress } from '../src/lib/progress';

let passed = 0;
const failures: string[] = [];

function check(name: string, condition: boolean, details = ''): void {
  if (condition) {
    passed += 1;
    return;
  }
  failures.push(name);
  console.log(`FAIL ${name}${details ? ` | ${details}` : ''}`);
}

const menu = renderToString(
  <MenuScreen progress={emptyProgress()} onPlay={() => {}} onReset={() => {}} />,
);
check('меню рендерится', menu.includes('БКА</span>') && menu.includes('головоломка'));
check('в меню есть кнопка старта', menu.includes('Начать'));
check('в меню есть блок уровней', menu.includes('level__num'));

const game = renderToString(
  <GameScreen
    level={1}
    bestStars={0}
    onWin={() => {}}
    onNext={() => {}}
    onExit={() => {}}
    onRestart={() => {}}
  />,
);
check('уровень рендерится', game.includes('class="board"'));
check('на площадке есть машины', game.includes('class="car '), 'машин нет');
check('есть кнопка отмены хода', game.includes('Отменить ход'));
check('есть подсказка', game.includes('Подсказка'));
check('нет оверлея до победы', !game.includes('overlay__card'));

const carCount = (game.match(/aria-label="[а-яё]+ машина/g) ?? []).length;
const expectedCars = generateLevel(1).cars.length;
check('все машины первого уровня отрендерены', carCount === expectedCars, `машин=${carCount}, ожидалось=${expectedCars}`);
check('на первом уровне есть машины', carCount >= 3, `машин=${carCount}`);

console.log(`\nПроверок: ${passed + failures.length}, пройдено: ${passed}`);
console.log(`FAILURES=${failures.length} WARNINGS=0`);
if (failures.length > 0) {
  const host = globalThis as { process?: { exitCode?: number } };
  if (host.process) host.process.exitCode = 1;
}
