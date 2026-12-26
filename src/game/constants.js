export const GRID_COUNT = 6; // 6x6 blocks => 7x7 roads
export const BLOCK_SIZE = 44;
export const ROAD_WIDTH = 14;
export const SIDEWALK_WIDTH = 3.2;
export const CELL_SIZE = BLOCK_SIZE + ROAD_WIDTH; // 58
export const CITY_SIZE = GRID_COUNT * CELL_SIZE + ROAD_WIDTH; // 362
export const HALF_CITY = CITY_SIZE / 2; // 181
export const LANE_OFFSET = 3.6;

export function getRoadCenter(index) {
  return -HALF_CITY + ROAD_WIDTH / 2 + index * CELL_SIZE;
}

export function getBlockCenter(index) {
  return -HALF_CITY + ROAD_WIDTH + BLOCK_SIZE / 2 + index * CELL_SIZE;
}

export const ROAD_CENTERS = Array.from({ length: GRID_COUNT + 1 }, (_, i) => getRoadCenter(i));
export const BLOCK_CENTERS = Array.from({ length: GRID_COUNT }, (_, i) => getBlockCenter(i));

export const GARAGE_BLOCK = { bx: 2, bz: 3 };
export const GARAGE_POS = {
  x: getBlockCenter(GARAGE_BLOCK.bx),
  z: getBlockCenter(GARAGE_BLOCK.bz) + BLOCK_SIZE / 2 - 4,
  yaw: 0
};

export const STARTING_MONEY = 1500;

// 12 diverse playable vehicles
export const CAR_CATALOG = [
  {
    id: 'sedan',
    name: 'Civic Pulse',
    category: 'Sedan',
    price: 0,
    unlocked: true,
    defaultColor: '#3b82f6',
    maxSpeed: 34,
    accel: 22,
    brake: 32,
    handling: 2.35,
    length: 4.5,
    width: 1.95,
    height: 1.42,
    bodyStyle: 'sedan',
    stats: { speed: 62, accel: 58, handling: 72 }
  },
  {
    id: 'taxi',
    name: 'Metro Taxi',
    category: 'Taxi',
    price: 500,
    unlocked: true,
    defaultColor: '#facc15',
    maxSpeed: 35,
    accel: 24,
    brake: 34,
    handling: 2.45,
    length: 4.6,
    width: 1.98,
    height: 1.48,
    bodyStyle: 'taxi',
    stats: { speed: 65, accel: 64, handling: 76 }
  },
  {
    id: 'pickup',
    name: 'Titan 4x4',
    category: 'Pickup',
    price: 1200,
    unlocked: false,
    defaultColor: '#f97316',
    maxSpeed: 36,
    accel: 24,
    brake: 30,
    handling: 2.0,
    length: 5.1,
    width: 2.15,
    height: 1.85,
    bodyStyle: 'pickup',
    stats: { speed: 66, accel: 63, handling: 60 }
  },
  {
    id: 'van',
    name: 'Cargo Runner',
    category: 'Van',
    price: 1400,
    unlocked: false,
    defaultColor: '#e2e8f0',
    maxSpeed: 33,
    accel: 21,
    brake: 31,
    handling: 1.95,
    length: 5.0,
    width: 2.15,
    height: 2.05,
    bodyStyle: 'van',
    stats: { speed: 58, accel: 55, handling: 58 }
  },
  {
    id: 'muscle',
    name: 'V8 Dominator',
    category: 'Muscle',
    price: 1800,
    unlocked: false,
    defaultColor: '#ef4444',
    maxSpeed: 42,
    accel: 29,
    brake: 30,
    handling: 2.08,
    length: 4.75,
    width: 2.05,
    height: 1.32,
    bodyStyle: 'muscle',
    stats: { speed: 78, accel: 82, handling: 62 }
  },
  {
    id: 'suv',
    name: 'Atlas GT',
    category: 'SUV',
    price: 2400,
    unlocked: false,
    defaultColor: '#10b981',
    maxSpeed: 38,
    accel: 25,
    brake: 34,
    handling: 2.18,
    length: 4.85,
    width: 2.18,
    height: 1.82,
    bodyStyle: 'suv',
    stats: { speed: 70, accel: 68, handling: 66 }
  },
  {
    id: 'police_car',
    name: 'Interceptor PD',
    category: 'Police',
    price: 3000,
    unlocked: false,
    defaultColor: '#111827',
    maxSpeed: 44,
    accel: 31,
    brake: 38,
    handling: 2.55,
    length: 4.65,
    width: 2.0,
    height: 1.48,
    bodyStyle: 'police',
    stats: { speed: 82, accel: 80, handling: 82 }
  },
  {
    id: 'drift',
    name: 'Drift King Z',
    category: 'Sports',
    price: 3600,
    unlocked: false,
    defaultColor: '#ec4899',
    maxSpeed: 46,
    accel: 33,
    brake: 36,
    handling: 2.85,
    length: 4.45,
    width: 2.02,
    height: 1.24,
    bodyStyle: 'sports',
    stats: { speed: 85, accel: 84, handling: 94 }
  },
  {
    id: 'coupe',
    name: 'Apex GT-R',
    category: 'Sports',
    price: 4200,
    unlocked: false,
    defaultColor: '#f59e0b',
    maxSpeed: 48,
    accel: 34,
    brake: 38,
    handling: 2.68,
    length: 4.55,
    width: 2.06,
    height: 1.24,
    bodyStyle: 'sports',
    stats: { speed: 88, accel: 86, handling: 88 }
  },
  {
    id: 'cyber_suv',
    name: 'Nomad Armored',
    category: 'SUV',
    price: 5200,
    unlocked: false,
    defaultColor: '#475569',
    maxSpeed: 43,
    accel: 30,
    brake: 38,
    handling: 2.35,
    length: 4.95,
    width: 2.24,
    height: 1.78,
    bodyStyle: 'suv',
    stats: { speed: 80, accel: 78, handling: 74 }
  },
  {
    id: 'shadow',
    name: 'Shadow V10',
    category: 'Supercar',
    price: 6800,
    unlocked: false,
    defaultColor: '#1e293b',
    maxSpeed: 52,
    accel: 38,
    brake: 42,
    handling: 2.82,
    length: 4.6,
    width: 2.12,
    height: 1.18,
    bodyStyle: 'super',
    stats: { speed: 94, accel: 92, handling: 91 }
  },
  {
    id: 'supercar',
    name: 'Nova Hyperion',
    category: 'Supercar',
    price: 9000,
    unlocked: false,
    defaultColor: '#a855f7',
    maxSpeed: 58,
    accel: 44,
    brake: 45,
    handling: 2.95,
    length: 4.65,
    width: 2.15,
    height: 1.14,
    bodyStyle: 'super',
    stats: { speed: 99, accel: 98, handling: 96 }
  }
];

export const CAR_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#facc15',
  '#10b981', '#06b6d4', '#3b82f6', '#6366f1',
  '#a855f7', '#ec4899', '#f8fafc', '#1e293b'
];

export const TRAFFIC_COLORS = [
  '#e2e8f0', '#94a3b8', '#475569', '#ef4444',
  '#3b82f6', '#10b981', '#f59e0b', '#f97316',
  '#0ea5e9', '#d946ef', '#1e293b', '#fef08a'
];

export const OUTFIT_CATALOG = [
  { id: 'street', name: 'Street Blue', jacket: '#0ea5e9', shirt: '#f8fafc', pants: '#1e293b', shoe: '#e2e8f0', hair: '#261a14', skin: '#f1c27d', price: 0 },
  { id: 'crimson', name: 'Crimson Racer', jacket: '#dc2626', shirt: '#111827', pants: '#1f2937', shoe: '#f8fafc', hair: '#1c1917', skin: '#e0ac69', price: 0 },
  { id: 'neon', name: 'Cyber Emerald', jacket: '#10b981', shirt: '#0f172a', pants: '#111827', shoe: '#22d3ee', hair: '#0f172a', skin: '#c68642', price: 350 },
  { id: 'gold', name: 'VIP Gold', jacket: '#f59e0b', shirt: '#fef9c3', pants: '#0f172a', shoe: '#facc15', hair: '#3b2416', skin: '#f1c27d', price: 800 },
  { id: 'shadow', name: 'Stealth Ops', jacket: '#1e293b', shirt: '#334155', pants: '#09090b', shoe: '#475569', hair: '#111827', skin: '#d8a47f', price: 600 }
];

export const SHOP_ITEMS = [
  { id: 'medkit', name: 'Medkit', desc: 'Restore +50 Health immediately.', price: 150, icon: '💊' },
  { id: 'full_heal', name: 'Full Armor & Heal', desc: 'Restore Health to 100% and refill Nitro.', price: 300, icon: '🛡️' },
  { id: 'nitro', name: 'Nitro Refill', desc: 'Refill your car Nitro boost tank to 100%.', price: 120, icon: '⚡' },
  { id: 'bribe', name: 'Clear Wanted Level', desc: 'Call a contact to clear police heat right away.', price: 400, icon: '🕶️' }
];

export const HOUSES_CATALOG = [
  { id: 'house_west', name: 'Parkside Cottage', price: 2200, income: 80, bx: 0, bz: 1 },
  { id: 'house_east', name: 'Sunset Loft', price: 4000, income: 140, bx: 5, bz: 2 },
  { id: 'house_south', name: 'Emerald Villa', price: 6500, income: 220, bx: 2, bz: 5 },
  { id: 'house_north', name: 'Skyline Penthouse', price: 11000, income: 350, bx: 5, bz: 4 }
];

export const ACHIEVEMENTS_CATALOG = [
  { id: 'first_car', name: 'New Wheels', desc: 'Purchase a vehicle from the Garage.', reward: 250, icon: '🚗' },
  { id: 'speed_demon', name: 'Speed Demon', desc: 'Hit 160 KM/H in any vehicle.', reward: 300, icon: '🔥' },
  { id: 'mission_pro', name: 'City Hustler', desc: 'Complete 3 missions.', reward: 400, icon: '🏆' },
  { id: 'race_winner', name: 'Street Champion', desc: 'Win a Street Race against AI rivals.', reward: 600, icon: '🏁' },
  { id: 'collector', name: 'Treasure Hunter', desc: 'Collect 5 cash pickups around the city.', reward: 350, icon: '💰' },
  { id: 'homeowner', name: 'Property Mogul', desc: 'Buy your first house in the city.', reward: 500, icon: '🏠' },
  { id: 'secret_finder', name: 'Explorer', desc: 'Discover a secret location.', reward: 450, icon: '🗺️' },
  { id: 'evader', name: 'Ghost Driver', desc: 'Escape a police chase.', reward: 400, icon: '🚓' }
];

export const SECRET_LOCATIONS = [
  { id: 'sec_fountain', name: 'Emerald Fountain Plaza', x: getBlockCenter(1), z: getBlockCenter(1), reward: 500 },
  { id: 'sec_alley', name: 'Downtown Back-Alley Stash', x: getBlockCenter(3) - 8, z: getBlockCenter(2) + 8, reward: 600 },
  { id: 'sec_overlook', name: 'South Park Secret Garden', x: getBlockCenter(4), z: getBlockCenter(4), reward: 550 }
];

export const SHOPS_BLOCKS = [
  { id: 'shop_central', name: 'City Mart 24/7', bx: 3, bz: 3 },
  { id: 'shop_north', name: 'AutoTune & Snacks', bx: 2, bz: 1 }
];

export const BUILDING_PALETTES = [
  { base: '#334155', accent: '#64748b', window: '#93c5fd' },
  { base: '#475569', accent: '#cbd5e1', window: '#fde68a' },
  { base: '#1e293b', accent: '#38bdf8', window: '#bae6fd' },
  { base: '#57534e', accent: '#d6d3d1', window: '#fed7aa' },
  { base: '#78716c', accent: '#e7e5e4', window: '#fef3c7' },
  { base: '#3f3f46', accent: '#a1a1aa', window: '#a5f3fc' },
  { base: '#64748b', accent: '#f1f5f9', window: '#fef08a' },
  { base: '#27272a', accent: '#f59e0b', window: '#fde047' },
  { base: '#8c6d62', accent: '#d7ccc8', window: '#fff8e1' },
  { base: '#4a5568', accent: '#90cdf4', window: '#e2e8f0' }
];
