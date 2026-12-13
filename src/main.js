// @ts-check
import { Config } from "./config.js";
import { fetchScene } from "./api.js";
import { buildDateRanges, computeAnomaly, verdictOf } from "./analysis.js";
import { drawAnomaly } from "./render.js";
import { $, showLoading, showError, showEmpty, setStatus } from "./ui.js";

/** @type {any} */
let map;
/** @type {any} */
let marker;
/** @type {any} */
let rect;

function initMap() {
  map = L.map("map").setView([Config.defaultLat, Config.defaultLon], Config.defaultZoom);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);
  map.on("click", (e) => {
    const lat = e.latlng.lat;
    const lon = e.latlng.lng;
    if (marker) marker.remove();
    marker = L.marker([lat, lon]).addTo(map);
    drawFrame(lat, lon);
    /** @type {HTMLInputElement} */ (document.getElementById("lat")).value = String(lat);
    /** @type {HTMLInputElement} */ (document.getElementById("lon")).value = String(lon);
  });
}

function drawFrame(lat, lon) {
  const dLat = (Config.kmMeters / 2) / 111320;
  const dLon = (Config.kmMeters / 2) / (111320 * Math.cos((lat * Math.PI) / 180));
  const bounds = [[lat - dLat, lon - dLon], [lat + dLat, lon + dLon]];
  if (rect) rect.remove();
  rect = L.rectangle(bounds, { color: "#c0392b", weight: 2, fillOpacity: 0.05 }).addTo(map);
}

async function run() {
  const lat = parseFloat(/** @type {HTMLInputElement} */ (document.getElementById("lat")).value);
  const lon = parseFloat(/** @type {HTMLInputElement} */ (document.getElementById("lon")).value);
  const dateStr = /** @type {HTMLInputElement} */ (document.getElementById("date")).value;
  const anchor = dateStr ? new Date(dateStr) : new Date();
  showLoading();
  try {
    const ranges = buildDateRanges(anchor);
    const baseline = [];
    for (const r of ranges.baseline) {
      baseline.push(await fetchScene({ lon, lat, dateFrom: r.from, dateTo: r.to }));
    }
    const current = await fetchScene({ lon, lat, dateFrom: ranges.current.from, dateTo: ranges.current.to });
    const res = computeAnomaly(baseline, current, ranges.current.to);
    if (res.confidence < Config.minValidPixelRatio) {
      showError("Недостаточно ясных снимков, попробуйте другой период");
      return;
    }
    drawAnomaly(/** @type {HTMLCanvasElement} */ (document.getElementById("result")), res);
    const verdict = verdictOf(res.anomalousRatio);
    const verdictText = verdict === "ok" ? "норма" : verdict === "check" ? "стоит проверить" : "сильное изменение";
    document.getElementById("anom").textContent = (res.anomalousRatio * 100).toFixed(1) + "%";
    document.getElementById("conf").textContent = (res.confidence * 100).toFixed(1) + "%";
    document.getElementById("last").textContent = res.lastClearDate;
    document.getElementById("verdict").textContent = verdictText;
    setStatus("Готово");
  } catch (e) {
    showError(e instanceof Error ? e.message : String(e));
  }
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}
window.addEventListener("DOMContentLoaded", () => {
  initMap();
  const btn = document.getElementById("run");
  if (btn) btn.addEventListener("click", run);
  const today = new Date().toISOString().slice(0, 10);
  const di = /** @type {HTMLInputElement} */ (document.getElementById("date"));
  if (di && !di.value) di.value = today;
});
