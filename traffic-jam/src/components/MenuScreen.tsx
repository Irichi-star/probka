import { useMemo, useState } from 'react';
import type { Progress } from '../lib/progress';
import { starsOf, totalStars } from '../lib/progress';

type Props = {
  progress: Progress;
  onPlay: (level: number) => void;
  onReset: () => void;
};

const MAX_LEVEL_CHIPS = 24;

export default function MenuScreen({ progress, onPlay, onReset }: Props) {
  const [rulesOpen, setRulesOpen] = useState(false);

  const levelChips = useMemo(() => {
    const last = Math.max(1, progress.level);
    const first = Math.max(1, last - MAX_LEVEL_CHIPS + 1);
    const chips: Array<{ level: number; stars: number }> = [];
    for (let level = first; level <= last; level += 1) {
      chips.push({ level, stars: starsOf(progress, level) });
    }
    return chips;
  }, [progress]);

  return (
    <div className="menu">
      <div className="menu__hero">
        <span className="menu__badge">головоломка</span>
        <h1 className="menu__title">
          ПРО<span>БКА</span>
        </h1>
        <p className="menu__lead">
          Разгрузите площадку: машина уезжает только тогда, когда путь до края свободен.
        </p>
      </div>

      <button type="button" className="btn btn--primary btn--wide" onClick={() => onPlay(progress.level)}>
        {progress.level === 1 && progress.solved === 0 ? 'Начать' : `Продолжить · уровень ${progress.level}`}
      </button>

      <div className="menu__stats">
        <div className="stat">
          <span className="stat__value">{progress.level}</span>
          <span className="stat__label">уровень</span>
        </div>
        <div className="stat">
          <span className="stat__value">{totalStars(progress)}</span>
          <span className="stat__label">звёзд</span>
        </div>
        <div className="stat">
          <span className="stat__value">{progress.solved}</span>
          <span className="stat__label">пройдено</span>
        </div>
      </div>

      <section className="menu__levels">
        <h2 className="menu__section-title">Уровни</h2>
        <div className="levels">
          {levelChips.map((chip) => (
            <button
              key={chip.level}
              type="button"
              className={chip.level === progress.level ? 'level level--current' : 'level'}
              onClick={() => onPlay(chip.level)}
              aria-label={`Уровень ${chip.level}${chip.stars > 0 ? `, звёзд: ${chip.stars}` : ''}`}
            >
              <span className="level__num">{chip.level}</span>
              <span className="level__stars">{chip.stars > 0 ? '★'.repeat(chip.stars) : ''}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="menu__rules">
        <button
          type="button"
          className="menu__toggle"
          onClick={() => setRulesOpen((value) => !value)}
          aria-expanded={rulesOpen}
        >
          Как играть {rulesOpen ? '▴' : '▾'}
        </button>
        {rulesOpen && (
          <ul className="rules">
            <li>Нажмите на машину — она поедет вперёд и уедет за край, если дорога свободна.</li>
            <li>Если на пути стоит другая машина, она дрогнет и останется на месте.</li>
            <li>Задача — освободить всю площадку, снимая машины в правильном порядке.</li>
            <li>Звёзды: 3 — без промахов и подсказок, 2 — почти чисто, 1 — за прохождение.</li>
            <li>Кнопки сверху: отменить ход, подсказать доступные машины, начать заново.</li>
            <li>Горячие клавиши на компьютере: R — заново, Z — отмена, H — подсказка, Esc — меню.</li>
          </ul>
        )}
      </section>

      <footer className="menu__footer">
        <p>Прогресс сохраняется автоматически и не требует входа в аккаунт.</p>
        <button
          type="button"
          className="menu__reset"
          onClick={() => {
            if (window.confirm('Сбросить прогресс и начать с первого уровня?')) onReset();
          }}
        >
          Сбросить прогресс
        </button>
      </footer>
    </div>
  );
}
