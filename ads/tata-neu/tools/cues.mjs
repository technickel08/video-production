// prints the caption cues [{t0,t1,text}] from the same timeline the page uses
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const D = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const film = await import(path.join(D, 'film.js'));
film.setup(JSON.parse(fs.readFileSync(path.join(D, 'voices/dur.json'))));
console.log(JSON.stringify(film.srtCues(), null, 1));
