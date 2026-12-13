// @ts-check
import { Config } from "./config.js";

/**
 * @param {Date} d
 * @returns {string}
 */
function iso(d) { return d.toISOString().slice(0, 10); }

/**
 * Строит диапазоны дат для базовой линии и текущего состояния.
 * @param {Date} anchor
 * @returns {{baseline: {from:string,to:string}[], current:{from:string,to:string}}}
 */
export function buildDateRanges(anchor) {
  const curTo = new Date(anchor);
  const curFrom = new Date(anchor);
  curFrom.setDate(curFrom.getDate() - Config.currentDays);
  const baseline = [];
  for (let i = Config.baselineMonths; i >= 1; i--) {
    const to = new Date(anchor);
    to.setMonth(to.getMonth() - (i - 1));
    const from = new Date(to);
    from.setMonth(from.getMonth() - 1);
    baseline.push({ from: iso(from), to: iso(to) });
  }
  return { baseline, current: { from: iso(curFrom), to: iso(curTo) } };
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
function medianSorted(arr) {
  const s = [...arr].sort((a,b)=>a-b);
  const n = s.length;
  if (n === 0) return 0;
  return n % 2 ? s[(n-1)/2] : (s[n/2-1]+s[n/2])/2;
}

/**
 * Устойчивый z-score через MAD.
 * @param {number} x
 * @param {number[]} samples
 * @returns {number}
 */
export function robustZ(x, samples) {
  const med = medianSorted(samples);
  const devs = samples.map(v => Math.abs(v - med));
  const mad = medianSorted(devs) || 1;
  const scale = 1.4826 * mad || 1;
  return (x - med) / scale;
}

/**
 * @param {ImageData} img
 * @param {number} idx
 * @returns {boolean}
 */
function valid(img, idx) {
  const i = idx * 4;
  return !(img.data[i] === 0 && img.data[i+1] === 0 && img.data[i+2] === 0);
}

/**
 * Вычисляет аномалию.
 * @param {ImageData[]} baseline
 * @param {ImageData} current
 * @param {string} lastClearDate
 * @returns {import("./types.js").AnalysisResult}
 */
export function computeAnomaly(baseline, current, lastClearDate) {
  const w = current.width;
  const h = current.height;
  const n = w * h;
  const mask = new Uint8Array(n);
  let validCount = 0;
  let anomCount = 0;

  const bNdvi = Array.from({length:n}, () => []);
  const bBsi = Array.from({length:n}, () => []);
  const bBr = Array.from({length:n}, () => []);

  for (const img of baseline) {
    for (let i = 0; i < n; i++) {
      if (!valid(img, i)) continue;
      const k = i * 4;
      bNdvi[i].push(img.data[k]);
      bBsi[i].push(img.data[k+1]);
      bBr[i].push(img.data[k+2]);
    }
  }

  for (let i = 0; i < n; i++) {
    if (!valid(current, i)) continue;
    const samplesN = bNdvi[i].length;
    if (samplesN < 3) continue; // недостаточно наблюдений
    validCount++;
    const k = i * 4;
    const curN = current.data[k];
    const curB = current.data[k+1];
    const curR = current.data[k+2];
    const zN = robustZ(curN, bNdvi[i]);
    const zB = robustZ(curB, bBsi[i]);
    const zR = robustZ(curR, bBr[i]);
    const ndviDrop = curN < (medianSorted(bNdvi[i]) - Config.ndviDropThreshold);
    const bsiRise = curB > (medianSorted(bBsi[i]) + Config.bsiRiseThreshold);
    const brRise = curR > (medianSorted(bBr[i]) + Config.brightnessRiseThreshold);
    const anom = ndviDrop && (bsiRise || brRise) && (zN < -Config.zScoreThreshold);
    if (anom) { mask[i] = 1; anomCount++; }
  }

  const confidence = validCount / n;
  const anomalousRatio = validCount > 0 ? anomCount / validCount : 0;
  return { anomalousRatio, confidence, lastClearDate, mask, width: w, height: h };
}

/**
 * @param {number} ratio
 * @returns {"ok"|"check"|"strong"}
 */
export function verdictOf(ratio) {
  if (ratio < Config.verdict.ok) return "ok";
  if (ratio < Config.verdict.check) return "check";
  return "strong";
}
