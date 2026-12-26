import { CAR_CATALOG, STARTING_MONEY } from './constants.js';

const SAVE_KEY = 'city_life_3d_save_v2';

export function getDefaultSave() {
  return {
    money: STARTING_MONEY,
    xp: 0,
    level: 1,
    health: 100,
    ownedCars: CAR_CATALOG.filter((c) => c.unlocked).map((c) => c.id),
    selectedCarId: 'sedan',
    selectedColor: CAR_CATALOG[0].defaultColor,
    ownedOutfits: ['street', 'crimson'],
    selectedOutfitId: 'street',
    ownedHouses: [],
    achievements: [],
    discoveredSecrets: [],
    completedMissions: 0,
    collectedPickups: 0,
    racesWon: 0
  };
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return getDefaultSave();
    const parsed = JSON.parse(raw);
    return { ...getDefaultSave(), ...parsed };
  } catch {
    return getDefaultSave();
  }
}

export function persistSave(data) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / privacy mode issues
  }
}

export function clearSave() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}
