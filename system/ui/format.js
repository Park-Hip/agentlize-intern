const integer = new Intl.NumberFormat("vi-VN");

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

export function decimal(value, digits = 2) {
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits }).format(value);
}

export function vnd(value) {
  return `${integer.format(value)} đ`;
}

export function percent(value) {
  return `${Math.round(value * 100)}%`;
}

export function usd(value) {
  return `${decimal(value, 3)} USD`;
}

export function seconds(value) {
  return `${decimal(value, 1)} giây`;
}

export function clock(value) {
  const whole = Math.floor(value);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function joinWords(items) {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} và ${items[items.length - 1]}`;
}
