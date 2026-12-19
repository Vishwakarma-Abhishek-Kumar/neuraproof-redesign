/**
 * Where everything stands in The Night Shelf, in metres. Shared by the world
 * (which builds it) and the script (whose camera flies through it).
 *
 * The street runs along +z towards the bar's front wall at z = 10. Inside, the
 * counter runs across the room near the back; behind the bartender is the
 * bar's famous wall of bottles: a deep stepped shelf laid out in blocks with
 * narrow aisles between them. From a bar stool it is a back-bar. From five
 * centimetres up, it is a city.
 */

export const FACADE_Z = 10;
export const DOOR = { x: 0, w: 1.1, h: 2.3 };
export const WINDOW = { x0: 1.5, x1: 4.6, y0: 0.7, y1: 2.6 };
export const BAR_SIGN = { x: 0, y: 3.15, w: 3.6, h: 0.9 };
export const LAST_CALL_SIGN = { x: -4.3, y: 4.5, w: 4.6, h: 2.7 };

export const ROOM = { x0: -6, x1: 6, z0: -6.3, z1: FACADE_Z, h: 4.2 };
export const COUNTER = { front: -2.15, back: -2.85, x0: -4, x1: 4, top: 1.08 };
export const STOOLS_Z = -1.72;

export const GUEST = { x: 0.6, z: STOOLS_Z };
/**
 * The bartender works the back bar right behind the guest, close enough to
 * reach over the shelf for the bottle the night is about. He steps up to the
 * counter (towards +z) when he turns to pour.
 */
export const BARTENDER = { x: 1.16, z: -3.24, counterZ: -3.0 };
/**
 * The guest's glass: set in front of her right hand, 9 cm in from the
 * counter's edge, where she can take it with a lean (her arm is about 49 cm
 * from shoulder to wrist) and the bartender, leaning over, can still pour
 * into it.
 */
export const GLASS = { x: 0.68, y: COUNTER.top, z: -2.24 };

/** The bottle city: blocks of 4 x 4 bottles with aisles between them. */
export const CITY = {
  top: 1.15,
  cell: 0.1,
  blockCells: 4,
  street: 0.14,
  cols: 13,
  rows: 5,
  x0: -3.44,
  z0: -3.4,
  /** Extra height of each row of blocks: the back rows step up like a skyline. */
  plinth: [0, 0, 0, 0.12, 0.24],
};
export const PERIOD = CITY.cell * CITY.blockCells + CITY.street;
export const BLOCK = CITY.cell * CITY.blockCells;

/** Centre line of the aisle that runs along x behind block-row r. */
export const avenueZ = (r: number) => CITY.z0 - r * PERIOD - BLOCK - CITY.street / 2;
/** Centre line of the aisle that runs along z to the right of block-column c. */
export const crossX = (c: number) => CITY.x0 + c * PERIOD + BLOCK + CITY.street / 2;
/** Centre of bottle cell (i, j) in block (c, r). */
export const cellX = (c: number, i: number) => CITY.x0 + c * PERIOD + CITY.cell * (i + 0.5);
export const cellZ = (r: number, j: number) => CITY.z0 - r * PERIOD - CITY.cell * (j + 0.5);

/**
 * The bottle the guest's question leads to: on a corner where two aisles meet,
 * in the front block, so the bartender can reach it over the shelf's edge.
 */
export const CHOSEN = { c: 8, r: 0, i: 3, j: 3 };
/** Where the chosen bottle stood in earlier cuts of the film; another bottle stands there now. */
export const FORMER_CHOSEN = { c: 8, r: 2, i: 3, j: 0 };
export const CHOSEN_POS = { x: cellX(CHOSEN.c, CHOSEN.i), z: cellZ(CHOSEN.r, CHOSEN.j) };
export const CHOSEN_HEIGHT = 0.34;

/** Camera height for "street level" in the bottle city. */
export const EYE = CITY.top + 0.046;
