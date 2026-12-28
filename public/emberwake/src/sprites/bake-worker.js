// Draws the sheets of the north off the main thread, so nothing ever stands still. In: { k, i } a creature and which part of its moves. Out: the finished sheet.
import * as north from './north.js';
import * as wilds from './wilds.js';
import { bake, palette } from './raster.js';
onmessage = e => { const { k, i } = e.data, d = north[k] || wilds[k], b = bake(d, d.parts?.[i]); postMessage({ k, i, W: b.W, H: b.H, anims: b.anims, data: b.data, pal: palette(d.mats), pal2: d.rage && palette(d.rage) }, [b.data.buffer]); };
