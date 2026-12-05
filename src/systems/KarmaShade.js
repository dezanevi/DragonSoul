// Ztmavení obrazu podle skryté karmy (state.karma – Světlo +1, Temná magie −1).
// Karma 0 a víc = normální obraz. Čím níž, tím tmavší a méně barevný obraz; nejtmavší je od
// KARMA_SHADE_FLOOR (−100) níž. Mění se plynule (CSS přechod na plátně hry).
export const KARMA_SHADE_FLOOR = -100;
const MAX_DARKEN = 0.45; // při −100: jas 55 %
const MAX_DESATURATE = 0.5; // při −100: sytost 50 %
const TRANSITION = 'filter 2.5s ease';

// 0 (žádné ztmavení) … 1 (nejtmavší, karma −100 a níž).
export function karmaShadeAmount(state) {
  const karma = Number(state?.karma) || 0;
  return Math.min(1, Math.max(0, karma / KARMA_SHADE_FLOOR));
}

export function karmaShadeFilter(state) {
  const t = karmaShadeAmount(state);
  if (t <= 0) return '';
  const brightness = (1 - MAX_DARKEN * t).toFixed(3);
  const saturate = (1 - MAX_DESATURATE * t).toFixed(3);
  return `brightness(${brightness}) saturate(${saturate})`;
}

// Nastaví filtr na plátno hry (state = null → normální obraz, např. v hlavním menu).
export function applyKarmaShade(game, state) {
  const canvas = game?.canvas;
  if (!canvas) return;
  if (!canvas.style.transition.includes('filter')) canvas.style.transition = TRANSITION;
  const filter = karmaShadeFilter(state);
  if (canvas.style.filter !== filter) canvas.style.filter = filter;
}
