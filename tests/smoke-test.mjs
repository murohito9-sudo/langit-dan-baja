import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer as createNetServer } from 'node:net';

const root = resolve(new URL('..', import.meta.url).pathname);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain' };

async function freePort() {
  const server = createNetServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolveClose) => server.close(resolveClose));
  return port;
}

const httpServer = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    const file = join(root, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(root)) throw new Error('invalid path');
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('not found');
  }
});

const httpPort = await freePort();
const debugPort = await freePort();
const profileDir = await mkdtemp(join(tmpdir(), 'skybreak-test-'));
const browser = process.env.CHROME_BIN || 'chromium';
let chrome;
let ws;
let seq = 0;
const pending = new Map();
const pageErrors = [];

try {
  await new Promise((resolveListen, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(httpPort, '127.0.0.1', resolveListen);
  });
  chrome = spawn(browser, [
    '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader',
    '--disable-background-networking', '--disable-default-apps', '--no-first-run',
    `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profileDir}`,
    `http://127.0.0.1:${httpPort}/`
  ], { stdio: 'ignore' });

  let targets;
  for (let tries = 0; tries < 80; tries++) {
    try {
      const response = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      targets = await response.json();
      if (targets.some((target) => target.type === 'page')) break;
    } catch {}
    await delay(250);
  }
  const page = targets?.find((target) => target.type === 'page');
  assert.ok(page?.webSocketDebuggerUrl, 'Chromium DevTools page is available');

  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolveOpen, rejectOpen) => {
    ws.addEventListener('open', resolveOpen, { once: true });
    ws.addEventListener('error', rejectOpen, { once: true });
  });
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') pageErrors.push(message.params.exceptionDetails.text);
    if (message.id && pending.has(message.id)) {
      const { resolve: resolveCall, reject: rejectCall } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) rejectCall(new Error(message.error.message));
      else resolveCall(message.result);
    }
  });

  function cdp(method, params = {}) {
    const id = ++seq;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolveCall, rejectCall) => pending.set(id, { resolve: resolveCall, reject: rejectCall }));
  }
  async function evaluate(expression) {
    const result = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result?.value;
  }
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await delay(2500);

  const boot = await evaluate(`({menu:!!document.querySelector('#screen-menu.active'),fatal:!document.querySelector('#fatal').classList.contains('hidden'),mode:SB.Main.mode,missionCount:SB.DATA.MISSIONS.length})`);
  assert.equal(boot.menu, true, 'main menu is visible');
  assert.equal(boot.fatal, false, 'fatal error screen is hidden');
  assert.equal(boot.mode, 'menu');
  assert.equal(boot.missionCount, 10);
  console.log('PASS startup: menu visible; 10 campaign missions loaded');

  await evaluate(`document.querySelector('#mainMenu [data-act="new"]').click()`);
  await evaluate(`document.getElementById('introSkip').click()`);
  await delay(400);
  assert.equal(await evaluate('SB.Main.mode'), 'mission', 'new campaign launches gameplay after skipped intro');
  assert.equal(await evaluate('SB.Main.mission.def.id'), 'm01');
  console.log('PASS campaign start: intro skip launches Mission 01');

  const before = await evaluate('SB.Main.player.pos.clone().toArray()');
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
  await delay(500);
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
  const after = await evaluate('SB.Main.player.pos.clone().toArray()');
  assert.ok(Math.hypot(...after.map((v, i) => v - before[i])) > 10, 'W input changes player position');
  console.log('PASS flight input: W moves the aircraft');

  const logic = await evaluate(`(() => {
    const s=SB.State, p=s.profile;
    const oldKills=p.stats.kills;
    const m=new SB.Mission(SB.DATA.MISSIONS_BY_ID.m01);
    m.onEnemyKilled({score:1,isBoss:false,type:'scout'});
    const killEventDidNotPersist=m.kills===1 && p.stats.kills===oldKills;
    s.completeMission('m01',{score:0,par:900,time:100,kills:1,secondaryDone:false});
    s.completeMission('m01',{score:1000,par:900,time:80,kills:0,secondaryDone:false});
    const bestRating=p.missions.m01.bestRating;
    const killsOnce=p.stats.kills===oldKills+1;
    const options=['LOW','MEDIUM','HIGH','ULTRA'];
    const presets=options.every(q=>{SB.Engine.setQuality(q);return SB.Engine.quality===q;});
    return {killEventDidNotPersist,killsOnce,bestRating,presets};
  })()`);
  assert.equal(logic.killEventDidNotPersist, true, 'kill event does not increment persistent kills before mission result');
  assert.equal(logic.killsOnce, true, 'mission result increments kill stat exactly once');
  assert.equal(logic.bestRating, 'S', 'best rating follows best score after replay');
  assert.equal(logic.presets, true, 'all four graphics presets are recognized');
  console.log('PASS progression: kill totals and best mission rating are consistent');
  console.log('PASS graphics: LOW/MEDIUM/HIGH/ULTRA are recognized by renderer');

  const missionIds = await evaluate(`(() => {
    const p=SB.State.profile;
    for(let n=1;n<=10;n++) p.missions['m'+String(n).padStart(2,'0')]={completed:true,bestScore:0,bestRating:'C',bestTime:99999,plays:1};
    SB.State.commit();
    const ids=[];
    for(const def of SB.DATA.MISSIONS){
      SB.Main.startMission(def.id);
      if(SB.Main.mode!=='mission'||!SB.Main.mission||SB.Main.mission.def.id!==def.id) throw new Error('mission did not start: '+def.id);
      ids.push(def.id);
      SB.Main.disposeMission();
    }
    return ids;
  })()`);
  assert.deepEqual(missionIds, Array.from({ length: 10 }, (_, i) => `m${String(i + 1).padStart(2, '0')}`));
  console.log('PASS mission lifecycle: all 10 definitions start and dispose');

  const defend = await evaluate(`(() => {
    SB.Main.startMission('m05');
    const m=SB.Main.mission;
    m.station.takeDamage(m.station.maxHp+1);
    const out={finished:m.finished,victory:m.victory,reason:m.result&&m.result.reason};
    SB.Main.disposeMission();
    return out;
  })()`);
  assert.equal(defend.finished, true);
  assert.equal(defend.victory, false);
  assert.equal(defend.reason, 'PERIMETER LOST');
  console.log('PASS defend failure: destroyed station ends Mission 05 as a defeat');

  const boss = await evaluate(`(() => {
    SB.Main.startMission('m09');
    SB.Enemies.clear();
    const boss=SB.Enemies.spawnBoss('warden',SB.Main.player.pos.clone().add(new THREE.Vector3(0,100,900)));
    boss.hp=boss.maxHp*0.6;
    SB.Enemies.update(1/60,SB.Main.player);
    const phase2=boss.phaseIdx;
    boss.hp=boss.maxHp*0.2;
    SB.Enemies.update(1/60,SB.Main.player);
    const phase3=boss.phaseIdx;
    SB.Main.disposeMission();
    return {phase2,phase3};
  })()`);
  assert.equal(boss.phase2, 1);
  assert.equal(boss.phase3, 2);
  console.log('PASS boss phases: Warden transitions through phases 2 and 3 at health thresholds');

  await evaluate(`SB.State.setSetting('graphics','ULTRA'); SB.Storage.flush()`);
  await cdp('Page.navigate', { url: `http://127.0.0.1:${httpPort}/` });
  await delay(2500);
  const reload = await evaluate(`({graphics:SB.State.settings().graphics,valid:!!SB.State.profile,menu:!!document.querySelector('#screen-menu.active')})`);
  assert.equal(reload.graphics, 'ULTRA', 'graphics preference survives reload');
  assert.equal(reload.valid, true);
  assert.equal(reload.menu, true);
  assert.deepEqual(pageErrors, [], 'no uncaught page exceptions');
  console.log('PASS save/reload: graphics setting and profile survive page reload');
  console.log('PASS runtime: no uncaught JavaScript exceptions');
  console.log('NOTE full human playthrough, touchscreen hardware, and real-GPU performance require manual/device testing.');
} finally {
  if (ws && ws.readyState === WebSocket.OPEN) ws.close();
  if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
    const stopped = once(chrome, 'exit');
    chrome.kill('SIGTERM');
    await stopped;
  }
  httpServer.close();
  for (let attempt = 0; attempt < 5; attempt++) {
    try { await rm(profileDir, { recursive: true, force: true, maxRetries: 2, retryDelay: 100 }); break; }
    catch (error) { if (attempt === 4) throw error; await delay(250); }
  }
}
