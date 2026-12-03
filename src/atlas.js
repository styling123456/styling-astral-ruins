// Right-handed world coordinates in metres. North points towards negative Z.
export const SPAWN = [0, 0, 39];
export const SITES = {
  camp: { name: '南境营地', en: 'SOUTHERN CAMP', pos: [0, 0, 39], color: '#efac70' },
  wind: { name: '风之观测台', en: 'WIND STATION', pos: [-43, 0, -1], color: '#9cdad1' },
  water: { name: '水钟观测台', en: 'TIDE STATION', pos: [43, 0, -4], color: '#81cacf' },
  stars: { name: '星空观测台', en: 'STAR STATION', pos: [1, 0, -51], color: '#cab4e5' },
  dome: { name: '白穹天文台', en: 'THE WHITE DOME', pos: [0, 0, -3], color: '#f4c588' },
  race: { name: '风翼竞速起点', en: 'RING CIRCUIT', pos: [-10, 0, 32], color: '#f2b27b' },
  archive: { name: '营地档案台', en: 'CAMP ARCHIVE', pos: [8, 0, 38], color: '#c1b5dd' },
  mirrors: { name: '折光庭院', en: 'MIRROR COURT', pos: [25, 0, 38], color: '#f2cc8a' },
};
export const MAIN_KEYS = ['wind', 'water', 'stars'];
export const MEMORIES = [
  {
    key: 'echo0',
    name: '风蚀碑的回声',
    pos: [-49, 0, 7],
    digit: '4',
    text: '风把四道刻痕留在第一枚铜片上。',
    area: '西侧',
  },
  {
    key: 'echo1',
    name: '水渠旁的回声',
    pos: [48, 0, 5],
    digit: '7',
    text: '守钟人在第二枚铜片上敲了七下。',
    area: '东侧',
  },
  {
    key: 'echo2',
    name: '星阶下的回声',
    pos: [-7, 0, -50],
    digit: '2',
    text: '北天最后两颗星，照亮了第三枚铜片。',
    area: '北侧',
  },
];
export const GRAINS = [
  [-3, 1, 35],
  [2, 1, 28],
  [-8, 1, 26],
  [7, 1, 7],
  [-12, 1, -4],
  [12, 1, -11],
  [-38, 1, 4],
  [-48, 1, -5],
  [38, 1, 3],
  [49, 1, -7],
  [-4, 1, -43],
  [7, 1, -54],
];
export const EMITTER = [18, 1.65, 38];
export const MIRRORS = [
  [25, 1.65, 38],
  [25, 1.65, 31],
  [34, 1.65, 31],
  [34, 1.65, 37],
];
export const RECEIVER = [40, 1.65, 37];
export const RINGS = [
  [-16, 5, 27],
  [-28, 7, 20],
  [-43, 9, 18],
  [-57, 10, 13],
  [-61, 12, -1],
  [-57, 13, -17],
  [-42, 12, -24],
  [-26, 10, -22],
];
export const THERMALS = [
  [-12, 0, 30],
  [-33, -8, 20],
  [-59, -8, 7],
  [-54, -8, -18],
  [22, -8, -26],
];
// Both the overview map and the world builder use these bridge endpoints.
export const BRIDGES = [
  { from: [0, 26], to: [0, 9], width: 5 },
  { from: [-13, 0], to: [-36, 0], width: 4.8 },
  { from: [13, -3], to: [36, -3], width: 4.8 },
  { from: [0, -15], to: [0, -44], width: 4.8 },
  { from: [10, 34], to: [21, 34], width: 5 },
];
// Include the entire playable canyon, with room for the player marker at its rim.
export const MAP_BOUNDS = { xMin: -111, xMax: 111, zMin: -114, zMax: 101 };
