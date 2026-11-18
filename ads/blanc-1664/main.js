// Page contract: window.READY, window.render(t), window.DUR, window.EV, window.TEXTS
import { textures } from './engine/toon.js';
import * as film from './film.js';
const Q = new URLSearchParams(location.search);
const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all(['700 80px Oleo', '400 80px Oleo', '80px Slab', '400 40px Jost', '500 40px Jost', '600 40px Jost'].map(f => document.fonts.load(f)));
textures();
let durs = {}; try { durs = await (await fetch('voices/dur.json')).json(); } catch (e) {}
film.setup(durs);
window.DUR = film.DUR; window.EV = film.events(); window.SRT = film.srtCues();
window.render = t => { g.setTransform(1, 0, 0, 1, 0, 0); film.renderFilm(g, t, Q); };
const sc = new OffscreenCanvas(1920, 1080).getContext('2d');
window.TEXTS = t => { sc.setTransform(1, 0, 0, 1, 0, 0); film.renderFilm(sc, t, new URLSearchParams('nosubs=1')); return film.texts(); };
window.READY = true;
