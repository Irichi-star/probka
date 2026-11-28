import type { CSSProperties } from 'react';
import type { Board as BoardModel, Car } from '../lib/board';
import { exitShiftPct, isHorizontal } from '../lib/board';
import { carLabel, useI18n } from '../lib/i18n';

export type LeavingCar = { car: Car; nonce: number };

type Props = {
  board: BoardModel;
  leaving: LeavingCar[];
  hintIds: number[];
  shakeId: number | null;
  disabled: boolean;
  onTap: (car: Car) => void;
};

function carStyle(board: BoardModel, car: Car, leaving: boolean): CSSProperties {
  const horizontal = isHorizontal(car);
  const style: Record<string, string | number> = {
    top: `${(car.row / board.rows) * 100}%`,
    left: `${(car.col / board.cols) * 100}%`,
    width: `${((horizontal ? car.len : 1) / board.cols) * 100}%`,
    height: `${((horizontal ? 1 : car.len) / board.rows) * 100}%`,
    '--tilt': `${((car.id % 3) - 1) * 1.2}deg`,
  };

  if (leaving) {
    const shift = exitShiftPct(board, car);
    if (car.dir === 'right' || car.dir === 'left') {
      style['--dx'] = `${shift}%`;
      style['--dy'] = '0%';
    } else {
      style['--dx'] = '0%';
      style['--dy'] = `${shift}%`;
    }
  }

  return style as CSSProperties;
}

function CarButton({
  board,
  car,
  leaving,
  hinted,
  shaking,
  disabled,
  onTap,
}: {
  board: BoardModel;
  car: Car;
  leaving: boolean;
  hinted: boolean;
  shaking: boolean;
  disabled: boolean;
  onTap: (car: Car) => void;
}) {
  const classes = ['car', `car--c${car.color % 6}`, `car--${car.dir}`];
  const { lang } = useI18n();
  if (isHorizontal(car)) classes.push('car--h');
  if (leaving) classes.push('car--leaving');
  if (hinted) classes.push('car--hinted');
  if (shaking) classes.push('car--shake');

  return (
    <button
      type="button"
      className={classes.join(' ')}
      style={carStyle(board, car, leaving)}
      aria-label={carLabel(lang, car)}
      tabIndex={leaving ? -1 : 0}
      disabled={disabled || leaving}
      onClick={() => onTap(car)}
    >
      <span className="car__body">
        <span className="car__face" aria-hidden="true">
          <span className="car__eyes">
            <span className="car__eye" />
            <span className="car__eye" />
          </span>
          <span className="car__mouth" />
        </span>
      </span>
    </button>
  );
}

export default function Board({ board, leaving, hintIds, shakeId, disabled, onTap }: Props) {
  const cells = [];
  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      cells.push(<div className="cell" key={`cell-${row}-${col}`} />);
    }
  }

  return (
    <div
      className="board"
      style={{ '--cols': board.cols, '--rows': board.rows } as CSSProperties}
    >
      <div className="board__grid" aria-hidden="true">
        {cells}
      </div>

      {(board.stars ?? []).map((star) => (
        <span
          key={`star-${star.id}`}
          className="pickup"
          style={
            {
              top: `${(star.row / board.rows) * 100}%`,
              left: `${(star.col / board.cols) * 100}%`,
              width: `${100 / board.cols}%`,
              height: `${100 / board.rows}%`,
            } as CSSProperties
          }
        >
          <span className="pickup__star" aria-hidden="true">
            ★
          </span>
        </span>
      ))}

      {board.cars.map((car) => (
        <CarButton
          key={car.id}
          board={board}
          car={car}
          leaving={false}
          hinted={hintIds.includes(car.id)}
          shaking={shakeId === car.id}
          disabled={disabled}
          onTap={onTap}
        />
      ))}

      {leaving.map(({ car, nonce }) => (
        <CarButton
          key={`leaving-${nonce}`}
          board={board}
          car={car}
          leaving
          hinted={false}
          shaking={false}
          disabled
          onTap={onTap}
        />
      ))}
    </div>
  );
}
