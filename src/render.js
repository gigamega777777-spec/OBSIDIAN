// @ts-check

/**
 * Рисует маску аномалий поверх canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {import("./types.js").AnalysisResult} res
 */
export function drawAnomaly(canvas, res) {
  canvas.width = res.width;
  canvas.height = res.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const img = ctx.createImageData(canvas.width, canvas.height);
  for (let i = 0; i < res.mask.length; i++) {
    if (res.mask[i] === 1) {
      const k = i * 4;
      img.data[k] = 220;
      img.data[k+1] = 60;
      img.data[k+2] = 60;
      img.data[k+3] = 150;
    }
  }
  ctx.putImageData(img, 0, 0);
}
