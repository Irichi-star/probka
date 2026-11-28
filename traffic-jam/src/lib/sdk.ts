// Тонкая обёртка над SDK Яндекс Игр: всё опционально, игра полностью работает и без него
// (локальная разработка, GitHub Pages, тесты).

import type { Progress } from './progress';
import { sanitizeProgress } from './progress';

export { AD_COOLDOWN_MS, AD_EVERY_LEVELS, AD_FIRST_DELAY_MS, shouldShowInterstitial } from './ads';

export type AdvCallbacks = {
  onOpen?: () => void;
  onClose?: (wasShown: boolean) => void;
  onError?: (error: unknown) => void;
};

export type RewardCallbacks = AdvCallbacks & { onRewarded?: () => void };

export type YandexPlayer = {
  getData?: (keys?: string[]) => Promise<Record<string, unknown>>;
  setData?: (data: Record<string, unknown>, flush?: boolean) => Promise<unknown>;
  isAuthorized?: () => boolean;
  getName?: () => string;
};

export type YandexSdk = {
  features?: {
    LoadingAPI?: { ready?: () => void };
    GameplayAPI?: { start?: () => void; stop?: () => void };
  };
  adv?: {
    showFullscreenAdv?: (options?: { callbacks?: AdvCallbacks }) => void;
    showRewardedVideo?: (options?: { callbacks?: RewardCallbacks }) => void;
  };
  getPlayer?: (options?: { scopes: boolean }) => Promise<YandexPlayer>;
  environment?: { i18n?: { lang?: string } };
  on?: (event: string, callback: () => void) => void;
  off?: (event: string, callback: () => void) => void;
};

type YandexGlobal = {
  YaGames?: { init: () => Promise<YandexSdk> };
};

const SDK_SCRIPT_TIMEOUT_MS = 5000;
export const CLOUD_KEY = 'progress';

function sdkScriptUrl(): string {
  // Для архива Яндекс Игр нужен относительный путь: платформа проксирует /sdk.js.
  // Для собственного домена можно заранее задать window.__YANDEX_SDK_URL__ (см. README).
  const override = (window as unknown as { __YANDEX_SDK_URL__?: string }).__YANDEX_SDK_URL__;
  if (typeof override === 'string' && override.length > 0) return override;
  return '/sdk.js';
}

function loadSdkScript(): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  const global = window as unknown as YandexGlobal;
  if (global.YaGames) return Promise.resolve(true);

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const script = document.createElement('script');
    script.src = sdkScriptUrl();
    script.async = true;
    script.onload = () => finish(Boolean((window as unknown as YandexGlobal).YaGames));
    script.onerror = () => finish(false);
    document.head.appendChild(script);
    window.setTimeout(() => finish(Boolean((window as unknown as YandexGlobal).YaGames)), SDK_SCRIPT_TIMEOUT_MS);
  });
}

let initPromise: Promise<YandexSdk | null> | null = null;

export function initYandex(): Promise<YandexSdk | null> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const loaded = await loadSdkScript();
    if (!loaded) return null;
    try {
      const global = window as unknown as YandexGlobal;
      if (!global.YaGames) return null;
      return await global.YaGames.init();
    } catch {
      return null;
    }
  })();
  return initPromise;
}
/** Сообщаем платформе, что игра загрузилась и готова к показу. */
export function sdkLoadingReady(sdk: YandexSdk | null): void {
  sdk?.features?.LoadingAPI?.ready?.();
}

export function sdkGameplayStart(sdk: YandexSdk | null): void {
  sdk?.features?.GameplayAPI?.start?.();
}

export function sdkGameplayStop(sdk: YandexSdk | null): void {
  sdk?.features?.GameplayAPI?.stop?.();
}

/** Язык интерфейса Яндекс Игр (ISO 639-1), если SDK доступен. */
export function getSdkLang(sdk: YandexSdk | null): string | undefined {
  return sdk?.environment?.i18n?.lang;
}

/** Показ межстраничной рекламы. Резолвится после закрытия блока. */
export function showInterstitial(sdk: YandexSdk | null): Promise<boolean> {
  const adv = sdk?.adv;
  if (!adv?.showFullscreenAdv) return Promise.resolve(false);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (shown: boolean) => {
      if (settled) return;
      settled = true;
      resolve(shown);
    };
    try {
      adv.showFullscreenAdv?.({
        callbacks: {
          onClose: (wasShown: boolean) => finish(Boolean(wasShown)),
          onError: () => finish(false),
        },
      });
      window.setTimeout(() => finish(false), 20_000);
    } catch {
      finish(false);
    }
  });
}

/** Видеореклама за награду: используется для бесплатной подсказки. */
export function showRewarded(sdk: YandexSdk | null): Promise<boolean> {
  const adv = sdk?.adv;
  if (!adv?.showRewardedVideo) return Promise.resolve(false);
  return new Promise((resolve) => {
    let rewarded = false;
    try {
      adv.showRewardedVideo?.({
        callbacks: {
          onRewarded: () => {
            rewarded = true;
          },
          onClose: () => resolve(rewarded),
          onError: () => resolve(false),
        },
      });
    } catch {
      resolve(false);
    }
  });
}

async function player(sdk: YandexSdk | null): Promise<YandexPlayer | null> {
  if (!sdk?.getPlayer) return null;
  try {
    return await sdk.getPlayer({ scopes: false });
  } catch {
    return null;
  }
}

export async function readCloud(sdk: YandexSdk | null): Promise<Progress | null> {
  const current = await player(sdk);
  if (!current?.getData) return null;
  try {
    const data = await current.getData([CLOUD_KEY]);
    if (!data || !(CLOUD_KEY in data)) return null;
    return sanitizeProgress(data[CLOUD_KEY]);
  } catch {
    return null;
  }
}

export async function writeCloud(sdk: YandexSdk | null, progress: Progress): Promise<void> {
  const current = await player(sdk);
  if (!current?.setData) return;
  try {
    await current.setData({ [CLOUD_KEY]: progress }, false);
  } catch {
    // облако недоступно — локальный прогресс уже сохранён
  }
}

