// The crop catalogue: look-ups over the definitions in config.js, plus the
// season rules that make planting a real choice.
import { CROPS, SEASONS } from './config.js';

/** The crop definition for `id`, or null. */
export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}

/** The season object for a 1-based day number. */
export function seasonForDay(day) {
  const index = Math.floor((day - 1) / SEASONS[0].days) % SEASONS.length;
  return SEASONS[index];
}

/** The day inside its season (1-based). */
export function dayInSeason(day) {
  return ((day - 1) % SEASONS[0].days) + 1;
}

/**
 * What one harvested crop sells for on `day`: double in its favourite season,
 * the plain price otherwise. Selling is priced at sell time, so holding a
 * harvest for its favourite season is a real decision.
 */
export function sellPriceOn(crop, day) {
  const season = seasonForDay(day);
  return crop.favourite === season.id ? crop.sellPrice * 2 : crop.sellPrice;
}

/** True when the crop's favourite season is the one `day` falls in. */
export function isFavouriteSeason(crop, day) {
  return crop.favourite === seasonForDay(day).id;
}

/** In winter every crop grows half as fast: it needs two watered days per stage. */
export function growthPerWateredDay(crop, day) {
  return seasonForDay(day).id === 'dingin' ? 0.5 : 1;
}

/** How many growth stages a crop has (seed .. ripe). */
export function stageCount(crop) {
  return crop.growDays + 1;
}
