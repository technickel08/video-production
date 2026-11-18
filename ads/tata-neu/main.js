// Page contract: window.READY, window.render(t), window.DUR, window.EV, window.TEXTS
import * as film from './film.js';
const Q = new URLSearchParams(location.search);
const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all(['700 80px Fredoka', '600 40px Fredoka', '500 30px Fredoka'].map(f => document.fonts.load(f)));
const logo = new Image(); logo.src = 'assets/tata-neu-logo.png'; await logo.decode();
film.setAssets(logo);
let durs = {}; try { durs = await (await fetch('voices/dur.json')).json(); } catch (e) {}
film.setup(durs);
window.DUR = film.DUR; window.EV = film.events(); window.SRT = film.srtCues();
window.render = t => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1920, 1080); film.renderFilm(g, t, Q); };
const sc = new OffscreenCanvas(1920, 1080).getContext('2d');
window.TEXTS = t => { sc.setTransform(1, 0, 0, 1, 0, 0); film.renderFilm(sc, t, new URLSearchParams('nosubs=1')); return film.texts(); };
window.READY = true;
