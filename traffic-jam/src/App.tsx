import { useCallback, useEffect, useRef, useState } from 'react';
import GameScreen from './components/GameScreen';
import MenuScreen from './components/MenuScreen';
import { getLang, resolveLang, setLang, t, type Lang } from './lib/i18n';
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
  getSdkLang,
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

/** Автозапуск уровня по URL (?play или ?level=N) — удобно для скриншотов и отладки. */
function initialLevelFromUrl(): number | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('level');
  if (raw !== null) {
    const parsed = Math.floor(Number(raw));
    if (Number.isFinite(parsed) && parsed >= 1) return parsed;
  }
  return params.has('play') ? 1 : null;
}

export default function App() {
  const [sdk, setSdk] = useState<YandexSdk | null>(null);
  const [progress, setProgress] = useState<Progress>(() => loadLocalProgress());
  const [level, setLevel] = useState<number | null>(initialLevelFromUrl);
  const [lang, setLangState] = useState<Lang>(() => getLang());

  const sessionStartedAt = useRef(Date.now());
  const lastAdAt = useRef(0);
  const playingRef = useRef(false);

  useEffect(() => {
    let alive = true;
    void initYandex().then(async (instance) => {
      if (!alive) return;
      setSdk(instance);
      sdkLoadingReady(instance);

      const resolved = resolveLang(getSdkLang(instance));
      setLang(resolved);
      setLangState(resolved);

      // Пауза/возобновление игры: системные диалоги и реклама SDK.
      if (instance?.on) {
        instance.on('game_api_pause', () => sdkGameplayStop(instance));
        instance.on('game_api_resume', () => {
          if (playingRef.current) sdkGameplayStart(instance);
        });
      }

      const cloud = await readCloud(instance);
      if (!alive || !cloud) return;
      setProgress((current) => mergeProgress(current, cloud));
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') document.title = t('game.title');
  }, [lang]);

  useEffect(() => {
    saveLocalProgress(progress);
  }, [progress]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) sdkGameplayStop(sdk);
      else if (playingRef.current) sdkGameplayStart(sdk);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [sdk]);

  const play = useCallback(
    (nextLevel: number) => {
      sdkGameplayStart(sdk);
      playingRef.current = true;
      setLevel(Math.max(1, Math.floor(nextLevel)));
    },
    [sdk],
  );

  const exit = useCallback(() => {
    sdkGameplayStop(sdk);
    playingRef.current = false;
    setLevel(null);
  }, [sdk]);

  const next = useCallback(() => {
    sdkGameplayStart(sdk);
    playingRef.current = true;
    setLevel((current) => (current === null ? null : current + 1));
  }, [sdk]);

  const resume = useCallback(() => {
    sdkGameplayStart(sdk);
    playingRef.current = true;
  }, [sdk]);

  const win = useCallback(
    (finishedLevel: number, stars: number, timeMs: number) => {
      sdkGameplayStop(sdk);
      playingRef.current = false;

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
    playingRef.current = false;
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
          onRestart={resume}
        />
      )}
    </div>
  );
}

