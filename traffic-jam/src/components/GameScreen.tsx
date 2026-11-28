import { useCallback, useEffect, useRef, useState } from 'react';
import Board, { type LeavingCar } from './Board';
import {
  applyMove,
  canMove,
  generateLevel,
  isSolved,
  movableCars,
  pathStars,
  starsFor,
  undoMove,
  type Car,
  type StarPickup,
} from '../lib/board';
import { fmt, useI18n } from '../lib/i18n';

type Props = {
  level: number;
  bestStars: number;
  onWin: (level: number, stars: number, timeMs: number) => void;
  onNext: () => void;
  onExit: () => void;
  onRestart: () => void;
};

function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export default function GameScreen({ level, bestStars, onWin, onNext, onExit, onRestart }: Props) {
  const [board, setBoard] = useState(() => generateLevel(level));
  const [leaving, setLeaving] = useState<LeavingCar[]>([]);
  const [history, setHistory] = useState<Array<{ car: Car; collected: StarPickup[] }>>([]);
  const [blocked, setBlocked] = useState(0);
  const [hints, setHints] = useState(0);
  const [hintIds, setHintIds] = useState<number[]>([]);
  const [shakeId, setShakeId] = useState<number | null>(null);
  const [result, setResult] = useState<{ stars: number; timeMs: number } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [collectedStars, setCollectedStars] = useState(0);

  const startedAt = useRef(performance.now());
  const nonceRef = useRef(0);
  const reportingRef = useRef(false);
  const shakeTimer = useRef<number | null>(null);
  const totalCars = useRef(board.cars.length);
  const totalStars = useRef(board.stars?.length ?? 0);

  useEffect(() => {
    if (result) return undefined;
    const timer = window.setInterval(() => setElapsed(performance.now() - startedAt.current), 500);
    return () => window.clearInterval(timer);
  }, [result]);

  useEffect(() => {
    if (leaving.length === 0) return undefined;
    const timer = window.setTimeout(() => setLeaving([]), 360);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  useEffect(
    () => () => {
      if (shakeTimer.current) window.clearTimeout(shakeTimer.current);
    },
    [],
  );

  const finish = useCallback(
    (blockedCount: number, hintCount: number, collectedCount: number) => {
      if (reportingRef.current) return;
      reportingRef.current = true;
      const timeMs = Math.round(performance.now() - startedAt.current);
      const allCollected = collectedCount >= (totalStars.current || 0);
      const stars = starsFor(blockedCount, hintCount, allCollected);
      setResult({ stars, timeMs });
      onWin(level, stars, timeMs);
    },
    [level, onWin],
  );

  const tap = useCallback(
    (car: Car) => {
      if (result) return;
      if (!canMove(board, car.id)) {
        setBlocked((value) => value + 1);
        setShakeId(car.id);
        if (shakeTimer.current) window.clearTimeout(shakeTimer.current);
        shakeTimer.current = window.setTimeout(() => setShakeId(null), 340);
        return;
      }

      const pathCollected = pathStars(board, car);
      const next = applyMove(board, car.id);
      if (pathCollected.length > 0) {
        const ids = new Set(pathCollected.map((star) => star.id));
        next.stars = (next.stars ?? []).filter((star) => !ids.has(star.id));
      }
      const newCollected = collectedStars + pathCollected.length;

      nonceRef.current += 1;
      setLeaving((list) => [...list, { car, nonce: nonceRef.current }]);
      setHistory((list) => [...list, { car, collected: pathCollected }]);
      setHintIds([]);
      setCollectedStars(newCollected);
      setBoard(next);
      if (isSolved(next)) finish(blocked, hints, newCollected);
    },
    [board, blocked, collectedStars, finish, hints, result],
  );

  const undo = useCallback(() => {
    if (result || history.length === 0) return;
    const entry = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setBoard((current) => {
      const restored = undoMove(current, entry.car);
      if (entry.collected.length > 0) {
        const ids = new Set(entry.collected.map((star) => star.id));
        const stars = [
          ...(current.stars ?? []).filter((star) => !ids.has(star.id)),
          ...entry.collected,
        ].sort((a, b) => a.id - b.id);
        return { ...restored, stars };
      }
      return restored;
    });
    setCollectedStars((value) => value - entry.collected.length);
    setLeaving([]);
  }, [history, result]);

  const hint = useCallback(() => {
    if (result) return;
    setHintIds(movableCars(board).map((car) => car.id));
    setHints((value) => value + 1);
  }, [board, result]);

  const restart = useCallback(() => {
    onRestart();
    const fresh = generateLevel(level);
    setBoard(fresh);
    setLeaving([]);
    setHistory([]);
    setBlocked(0);
    setHints(0);
    setHintIds([]);
    setShakeId(null);
    setResult(null);
    setElapsed(0);
    setCollectedStars(0);
    startedAt.current = performance.now();
    reportingRef.current = false;
    totalCars.current = fresh.cars.length;
    totalStars.current = fresh.stars?.length ?? 0;
  }, [level, onRestart]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === 'r' || key === 'к') restart();
      else if (key === 'z' || key === 'я') undo();
      else if (key === 'h' || key === 'р') hint();
      else if (key === 'escape') onExit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hint, onExit, restart, undo]);

  const { t } = useI18n();
  const left = board.cars.length;
  const progressPct = totalCars.current > 0 ? ((totalCars.current - left) / totalCars.current) * 100 : 0;

  return (
    <div className="game">
      <header className="hud">
        <button type="button" className="hud__icon" onClick={onExit} aria-label={t('hud.menu')}>
          ‹
        </button>
        <div className="hud__info">
          <span className="hud__level">{fmt(t('hud.level'), { n: level })}</span>
          <span className="hud__sub">
            {fmt(t('hud.sub'), { left, total: totalCars.current, time: formatTime(elapsed) })}
          </span>
        </div>
        <span
          className="hud__stars"
          aria-label={fmt(t('hud.starsAria'), { n: collectedStars, t: totalStars.current })}
        >
          ★ {collectedStars}/{totalStars.current}
        </span>
        <div className="hud__actions">
          <button
            type="button"
            className="hud__icon"
            onClick={undo}
            disabled={history.length === 0}
            aria-label={t('hud.undo')}
          >
            ↶
          </button>
          <button type="button" className="hud__icon" onClick={hint} aria-label={t('hud.hint')}>
            ?
          </button>
          <button type="button" className="hud__icon" onClick={restart} aria-label={t('hud.restart')}>
            ⟳
          </button>
        </div>
      </header>

      <div className="game__bar" aria-hidden="true">
        <span className="game__bar-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="game__stage">
        <Board
          board={board}
          leaving={leaving}
          hintIds={hintIds}
          shakeId={shakeId}
          disabled={Boolean(result)}
          onTap={tap}
        />
      </div>

      <p className="game__tip">
        {level === 1
          ? t('tip.first')
          : fmt(t('tip.best'), { stars: bestStars > 0 ? '★'.repeat(bestStars) : '—' })}
      </p>

      {result && (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="overlay__card">
            <span className="overlay__eyebrow">{fmt(t('hud.level'), { n: level })}</span>
            <h2 className="overlay__title">{t('overlay.title')}</h2>
            <div className="stars" aria-label={fmt(t('overlay.starsAria'), { n: result.stars })}>
              {[1, 2, 3].map((index) => (
                <span key={index} className={index <= result.stars ? 'star star--on' : 'star'}>
                  ★
                </span>
              ))}
            </div>
            {totalStars.current > 0 && (
              <p className="overlay__collected">
                {fmt(t('overlay.collected'), { n: collectedStars, t: totalStars.current })}
              </p>
            )}
            {totalStars.current > 0 && collectedStars >= totalStars.current && (
              <p className="overlay__allstars">{t('overlay.allStars')}</p>
            )}
            <dl className="overlay__stats">
              <div>
                <dt>{t('overlay.time')}</dt>
                <dd>{formatTime(result.timeMs)}</dd>
              </div>
              <div>
                <dt>{t('overlay.misses')}</dt>
                <dd>{blocked}</dd>
              </div>
              <div>
                <dt>{t('overlay.hints')}</dt>
                <dd>{hints}</dd>
              </div>
            </dl>
            <div className="overlay__actions">
              <button type="button" className="btn btn--primary" onClick={onNext}>
                {t('overlay.next')}
              </button>
              <button type="button" className="btn" onClick={restart}>
                {t('overlay.restart')}
              </button>
              <button type="button" className="btn btn--ghost" onClick={onExit}>
                {t('overlay.menu')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

