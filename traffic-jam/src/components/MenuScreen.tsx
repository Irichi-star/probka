import { useMemo, useState } from 'react';
import { fmt, useI18n } from '../lib/i18n';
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
  const { t } = useI18n();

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
        <span className="menu__badge">{t('menu.badge')}</span>
        <h1 className="menu__title">
          ПРО<span>БКА</span>
        </h1>
        <p className="menu__lead">{t('menu.lead')}</p>
      </div>

      <button type="button" className="btn btn--primary btn--wide" onClick={() => onPlay(progress.level)}>
        {progress.level === 1 && progress.solved === 0
          ? t('menu.start')
          : fmt(t('menu.continue'), { n: progress.level })}
      </button>

      <div className="menu__stats">
        <div className="stat">
          <span className="stat__value">{progress.level}</span>
          <span className="stat__label">{t('stat.level')}</span>
        </div>
        <div className="stat">
          <span className="stat__value">{totalStars(progress)}</span>
          <span className="stat__label">{t('stat.stars')}</span>
        </div>
        <div className="stat">
          <span className="stat__value">{progress.solved}</span>
          <span className="stat__label">{t('stat.solved')}</span>
        </div>
      </div>

      <section className="menu__levels">
        <h2 className="menu__section-title">{t('menu.levelsTitle')}</h2>
        <div className="levels">
          {levelChips.map((chip) => (
            <button
              key={chip.level}
              type="button"
              className={chip.level === progress.level ? 'level level--current' : 'level'}
              onClick={() => onPlay(chip.level)}
              aria-label={
                chip.stars > 0
                  ? fmt(t('menu.levelAria'), { n: chip.level, s: chip.stars })
                  : fmt(t('hud.level'), { n: chip.level })
              }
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
          {t('menu.rulesToggle')} {rulesOpen ? '▴' : '▾'}
        </button>
        {rulesOpen && (
          <ul className="rules">
            <li>{t('rules.1')}</li>
            <li>{t('rules.2')}</li>
            <li>{t('rules.3')}</li>
            <li>{t('rules.4')}</li>
            <li>{t('rules.5')}</li>
            <li>{t('rules.6')}</li>
          </ul>
        )}
      </section>

      <footer className="menu__footer">
        <p>{t('menu.footer')}</p>
        <button
          type="button"
          className="menu__reset"
          onClick={() => {
            if (window.confirm(t('menu.resetConfirm'))) onReset();
          }}
        >
          {t('menu.reset')}
        </button>
      </footer>
    </div>
  );
}
