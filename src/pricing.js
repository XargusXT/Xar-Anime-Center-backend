// Reglas de precio (la fuente de verdad es el servidor)
export const PRICE_PER_EPISODE = 5; // CUP por capítulo

export function calcPrice(episodes) {
  const base = episodes * PRICE_PER_EPISODE;
  let discount = 0;
  if (episodes > 1000) discount = 0.45;
  else if (episodes > 200) discount = 0.25;
  return { base, discount, total: Math.round(base * (1 - discount)) };
}
