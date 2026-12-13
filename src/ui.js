// @ts-check

/**
 * @param {string} id
 * @returns {HTMLElement}
 */
export function $(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} not found`);
  return el;
}

/**
 * @param {string} text
 */
export function setStatus(text) {
  const el = document.getElementById("status");
  if (el) el.textContent = text;
}

export function showLoading() { setStatus("Загрузка..."); }
export function showError(msg) { setStatus("Ошибка: " + msg); }
export function showEmpty() { setStatus("Нет данных"); }
