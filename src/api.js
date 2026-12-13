// @ts-check
import { Config } from "./config.js";

/**
 * @param {unknown} v
 * @returns {v is {lon:number, lat:number, dateFrom:string, dateTo:string}}
 */
function isRequest(v) {
  return !!v && typeof v === "object" &&
    typeof /** @type {any} */ (v).lon === "number" &&
    typeof /** @type {any} */ (v).lat === "number" &&
    typeof /** @type {any} */ (v).dateFrom === "string" &&
    typeof /** @type {any} */ (v).dateTo === "string";
}

/**
 * Запрашивает снимок у Worker, возвращает ImageData.
 * @param {{lon:number, lat:number, dateFrom:string, dateTo:string}} req
 * @returns {Promise<ImageData>}
 */
export async function fetchScene(req) {
  if (!isRequest(req)) throw new Error("Некорректный запрос");
  const res = await fetch(Config.workerUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    let msg = `Ошибка сервера: ${res.status}`;
    try {
      const j = await res.json();
      if (j && typeof j.error === "string") msg = j.error;
    } catch { /* ignore */ }
    throw new Error(msg);
  }
  const blob = await res.blob();
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas недоступен");
  ctx.drawImage(bitmap, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  bitmap.close();
  return data;
}
