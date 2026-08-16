// Math and unit conversion utilities

export function mmToMeters(mm) {
  return mm / 1000;
}

export function metersToMm(meters) {
  return Math.round(meters * 1000);
}

export function mmToInches(mm) {
  return (mm / 25.4).toFixed(1);
}

export function mmToFeetInches(mm) {
  const totalInches = mm / 25.4;
  const feet = Math.floor(totalInches / 12);
  const inches = (totalInches % 12).toFixed(1);
  return `${feet}' ${inches}"`;
}

export function formatArea(widthMm, heightMm) {
  const sqMeters = (widthMm * heightMm) / 1000000;
  const sqFeet = sqMeters * 10.7639;
  return {
    sqMeters: sqMeters.toFixed(2),
    sqFeet: sqFeet.toFixed(2)
  };
}

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}
