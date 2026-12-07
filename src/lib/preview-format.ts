export function formatTime(seconds: number) {
  const wholeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;

  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

export function formatPan(pan: number) {
  if (pan === 0) {
    return "Center";
  }

  const amount = Math.round(Math.abs(pan) * 100);

  return `${amount}% ${pan < 0 ? "left" : "right"}`;
}
