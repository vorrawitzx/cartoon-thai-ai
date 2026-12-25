// ใช้: node render.mjs <โฟลเดอร์> <เฟรม "0-299" หรือ "1,50,90"> [ข้ามทีละกี่เฟรม]
// ตัวแปร: W=540 (ความกว้างภาพ, 1080=เต็ม) RESUME=1 (ทำต่อจากเดิม) MAXSEC=240 (หยุดเองก่อนหมดเวลา แล้วรันซ้ำด้วย RESUME=1)
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process'; import { pathToFileURL } from 'url';
const roots = ['', process.cwd() + '/node_modules/']; try { roots.push(execSync('npm root -g').toString().trim() + '/'); } catch {}
let chromium; for (const r of roots) for (const n of ['playwright', 'playwright-core']) { if (chromium) break; try { const m = r ? await import(pathToFileURL(path.join(r, n, 'index.mjs')).href) : await import(n); chromium = m.chromium; } catch {} }
if (!chromium) { console.log('NO_PLAYWRIGHT: run  npm i playwright && npx playwright install chromium'); process.exit(2); }
const [,, outdir, spec, step = '1'] = process.argv; fs.mkdirSync(outdir, { recursive: true });
const frames = []; for (const p of spec.split(',')) { if (p.includes('-')) { const [a, b] = p.split('-').map(Number); for (let f = a; f <= b; f += +step) frames.push(f); } else frames.push(+p); }
const name = (f) => path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`); const todo = frames.filter((f) => !(process.env.RESUME && fs.existsSync(name(f))));
const web = path.resolve('web'), srv = http.createServer((q, s) => { const p = path.join(web, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise((r) => srv.on('listening', r));
const SW = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']; let b;
for (const o of [{ args: SW }, { channel: 'chrome', args: ['--ignore-gpu-blocklist'] }]) { if (process.env.GPU && o.args === SW) continue; try { b = await chromium.launch(o); break; } catch (e) { console.log('launch:', String(e).slice(0, 120)); } }
const W = process.env.W || 540, pg = await b.newPage({ viewport: { width: 400, height: 700 } }); pg.on('pageerror', (e) => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html?w=${W}`); await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 240000 });
const err = await pg.evaluate(() => window.err); if (err) { console.log('PAGE ERROR', err); process.exit(1); }
const t0 = Date.now(), max = +(process.env.MAXSEC || 1e9); let n = 0;
for (const f of todo) { if ((Date.now() - t0) / 1000 > max) break; const d = await pg.evaluate((f) => { window.renderFrame(f); return document.getElementById('c').toDataURL('image/jpeg', 0.94); }, f); fs.writeFileSync(name(f), Buffer.from(d.split(',')[1], 'base64')); n++; }
console.log(`${n}/${todo.length} frames, ${((Date.now() - t0) / Math.max(1, n) / 1000).toFixed(2)} s/frame${n < todo.length ? ' -> STOPPED, run again with RESUME=1' : ' -> COMPLETE'}`); await b.close(); srv.close();
