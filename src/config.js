// @ts-check

/**
 * Все константы и пороги проекта. Менять стиль/числа — только здесь.
 * @readonly
 */
export const Config = Object.freeze({
  /** Адрес Cloudflare Worker (заполнить после деплоя). */
  workerUrl: "https://obsidian.anonim6767.workers.dev",

  /** Размер участка: 1 км = 100 пикселей при 10 м/пикс. */
  pixelsPerKm: 100,
  kmMeters: 1000,
  metersPerPixel: 10,

  /** Базовая линия: N месячных композитов. */
  baselineMonths: 6,
  /** Текущее состояние: последние N дней. */
  currentDays: 30,
  /** Максимальный диапазон дат, отправляемый на Worker (месяцев). */
  maxRangeMonths: 12,

  /** Пороги аномалии (в единицах шкалы 0..255 после масштабирования). */
  ndviDropThreshold: 25,
  bsiRiseThreshold: 20,
  brightnessRiseThreshold: 20,
  /** Порог устойчивого z-score (через MAD). */
  zScoreThreshold: 2.5,
  /** Минимальная доля валидных пикселей для результата. */
  minValidPixelRatio: 0.5,

  /** Вердикты по доле аномальных пикселей. */
  verdict: Object.freeze({
    ok: 0.1,
    check: 0.25,
  }),

  /** Формулы масштабирования (документация, дублируются в evalscript Worker'а):
   *  Значение 0 во всех каналах = невалидный пиксель.
   *  Канал = round(1 + (v - vMin)/(vMax - vMin) * 254), зажато в [1,255].
   *  NDVI: vMin=-1, vMax=1.
   *  BSI:  vMin=-1, vMax=1.
   *  Яркость: vMin=0, vMax=1 (отражение).
   */
  scaling: Object.freeze({
    ndvi: Object.freeze({ min: -1, max: 1 }),
    bsi: Object.freeze({ min: -1, max: 1 }),
    brightness: Object.freeze({ min: 0, max: 1 }),
  }),

  /** Leaflet. */
  defaultLat: 55.7558,
  defaultLon: 37.6173,
  defaultZoom: 13,
});
