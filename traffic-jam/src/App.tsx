import { useCallback, useEffect, useRef, useState } from 'react';
import GameScreen from './components/GameScreen';
import MenuScreen from './components/MenuScreen';
import {
  applyWin,
  emptyProgress,
  loadLocalProgress,
  mergeProgress,
  saveLocalProgress,
  starsOf,
  type Progress,
} from './lib/progress';
import {
  initYandex,
  readCloud,
  sdkGameplayStart,
  sdkGameplayStop,
  sdkLoadingReady,
  shouldShowInterstitial,
  showInterstitial,
  writeCloud,
  type YandexSdk,
} from './lib/sdk';

export default function App() {
  const [sdk, setSdk] = useState<YandexSdk | null>(null);
  const [progress, setProgress] = useState<Progress>(() => loadLocalProgress());
  const [level, setLevel] = useState<number | null>(null);

  const sessionStartedAt = useRef(Date.now());
  const lastAdAt = useRef(0);

  useEffect(() => {
    let alive = true;
    void initYandex().then(async (instance) => {
      if (!alive) return;
      setSdk(instance);
      sdkLoadingReady(instance);
      const cloud = await readCloud(instance);
      if (!alive || !cloud) return;
      setProgress((current) => mergeProgress(current, cloud));
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    saveLocalProgress(progress);
  }, [progress]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) sdkGameplayStop(sdk);
      else if (level !== null) sdkGameplayStart(sdk);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [level, sdk]);

  const play = useCallback(
    (nextLevel: number) => {
      sdkGameplayStart(sdk);
      setLevel(Math.max(1, Math.floor(nextLevel)));
    },
    [sdk],
  );

  const exit = useCallback(() => {
    sdkGameplayStop(sdk);
    setLevel(null);
  }, [sdk]);

  const next = useCallback(() => {
    sdkGameplayStart(sdk);
    setLevel((current) => (current === null ? null : current + 1));
  }, [sdk]);

  const win = useCallback(
    (finishedLevel: number, stars: number, timeMs: number) => {
      const updated = applyWin(progress, finishedLevel, stars, timeMs);
      setProgress(updated);
      void writeCloud(sdk, updated);

      const now = Date.now();
      const showAd = shouldShowInterstitial({
        level: finishedLevel,
        now,
        sessionStartedAt: sessionStartedAt.current,
        lastAdAt: lastAdAt.current,
      });
      if (showAd) {
        lastAdAt.current = now;
        void showInterstitial(sdk);
      }
    },
    [progress, sdk],
  );

  const reset = useCallback(() => {
    const fresh = emptyProgress();
    setProgress(fresh);
    setLevel(null);
    void writeCloud(sdk, fresh);
  }, [sdk]);

  return (
    <div className="app">
      {level === null ? (
        <MenuScreen progress={progress} onPlay={play} onReset={reset} />
      ) : (
        <GameScreen
          key={level}
          level={level}
          bestStars={starsOf(progress, level)}
          onWin={win}
          onNext={next}
          onExit={exit}
        />
      )}
    </div>
  );
}
