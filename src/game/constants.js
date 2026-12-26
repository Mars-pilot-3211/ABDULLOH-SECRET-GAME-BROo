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
    id: 'muscle',
    name: 'V8 Dominator',
    category: 'Muscle',
    price: 1800,
    unlocked: false,
    defaultColor: '#ef4444',
    maxSpeed: 42,
    accel: 29,
    brake: 30,
    handling: 2.05,
    length: 4.75,
    width: 2.05,
    height: 1.32,
    bodyStyle: 'muscle',
    stats: { speed: 78, accel: 82, handling: 60 }
  },
  {
    id: 'suv',
    name: 'Atlas GT',
    category: 'SUV',
    price: 2500,
    unlocked: false,
    defaultColor: '#10b981',
    maxSpeed: 38,
    accel: 25,
    brake: 34,
    handling: 2.15,
    length: 4.85,
    width: 2.18,
    height: 1.82,
    bodyStyle: 'suv',
    stats: { speed: 70, accel: 68, handling: 65 }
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
    handling: 2.65,
    length: 4.55,
    width: 2.06,
    height: 1.24,
    bodyStyle: 'sports',
    stats: { speed: 88, accel: 86, handling: 88 }
  },
  {
    id: 'supercar',
    name: 'Nova Hyperion',
    category: 'Supercar',
    price: 8500,
    unlocked: false,
    defaultColor: '#a855f7',
    maxSpeed: 56,
    accel: 42,
    brake: 44,
    handling: 2.9,
    length: 4.65,
    width: 2.15,
    height: 1.14,
    bodyStyle: 'super',
    stats: { speed: 99, accel: 97, handling: 95 }
  }
];

export const CAR_COLORS = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#10b981',
  '#06b6d4',
  '#3b82f6',
  '#6366f1',
  '#a855f7',
  '#ec4899',
  '#f8fafc',
  '#94a3b8',
  '#1e293b'
];

export const TRAFFIC_COLORS = [
  '#e2e8f0',
  '#94a3b8',
  '#475569',
  '#ef4444',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#f97316',
  '#0ea5e9',
  '#d946ef',
  '#1e293b',
  '#fef08a'
];

export const STARTING_MONEY = 1200;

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
