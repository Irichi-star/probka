// Политика показа рекламы — отдельный модуль без зависимостей,
// чтобы её можно было проверять тестами и переиспользовать.

export const AD_FIRST_DELAY_MS = 90_000;
export const AD_COOLDOWN_MS = 60_000;
export const AD_EVERY_LEVELS = 3;

export type AdContext = {
  /** номер только что пройденного уровня */
  level: number;
  /** текущее время, мс */
  now: number;
  /** когда началась сессия, мс */
  sessionStartedAt: number;
  /** когда в последний раз показывали рекламу (0 — не показывали) */
  lastAdAt: number;
};

/**
 * Полноэкранный блок показываем только между уровнями: не чаще раза в минуту,
 * не в первые 1,5 минуты сессии и не после каждого уровня.
 * Так игра не раздражает и проходит модерацию Яндекса.
 */
export function shouldShowInterstitial(context: AdContext): boolean {
  if (context.level <= 0 || context.level % AD_EVERY_LEVELS !== 0) return false;
  if (context.now - context.sessionStartedAt < AD_FIRST_DELAY_MS) return false;
  if (context.lastAdAt > 0 && context.now - context.lastAdAt < AD_COOLDOWN_MS) return false;
  return true;
}
