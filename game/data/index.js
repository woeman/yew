// The whole game's content in one object. Modders (and ChatGPT) mostly work in these files.
import { TILES } from './tiles.js';
import { MAPS } from './maps.js';
import { UNITS } from './units.js';
import { ENEMIES } from './enemies.js';
import { ARROWS } from './arrows.js';
import { UPGRADES, DOCTRINE, DRILL } from './upgrades.js';
import { WEATHER } from './weather.js';
import { HEROES } from './heroes.js';
import { EVENTS } from './events.js';
import { HISTORY } from './history.js';
import { MODES } from './modes.js';
import { CAMERAS, CAMERA_ORDER } from './cameras.js';
import { RULES } from './rules.js';
import { ADVISORS, ADVICE, MODE_ADVISOR } from './advisors.js';

export const DATA = { TILES, MAPS, UNITS, ENEMIES, ARROWS, UPGRADES, DOCTRINE, DRILL, WEATHER, HEROES, EVENTS, HISTORY, MODES, CAMERAS, CAMERA_ORDER, RULES, ADVISORS, ADVICE, MODE_ADVISOR };
export default DATA;
