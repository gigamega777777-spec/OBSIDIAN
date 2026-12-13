// @ts-check

/**
 * @typedef {{lat:number, lon:number}} LatLng
 * @typedef {{minLon:number, minLat:number, maxLon:number, maxLat:number}} BBox
 * @typedef {{r:number, g:number, b:number}} Rgb
 * @typedef {{width:number, height:number, data:Uint8ClampedArray}} ImageDataLike
 *
 * @typedef {Object} PixelStats
 * @property {number} ndvi
 * @property {number} bsi
 * @property {number} brightness
 * @property {boolean} valid
 *
 * @typedef {Object} Baseline
 * @property {number[][]} ndvi   // per-pixel arrays of observations
 * @property {number[][]} bsi
 * @property {number[][]} brightness
 * @property {number[][]} counts
 *
 * @typedef {Object} AnalysisResult
 * @property {number} anomalousRatio
 * @property {number} confidence
 * @property {string} lastClearDate
 * @property {Uint8Array} mask
 * @property {number} width
 * @property {number} height
 */

export {};
