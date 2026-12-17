const {chromium} = require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const {execFileSync} = require('node:child_process');
const repo = path.resolve(__dirname, '../..'), root = path.join(repo, 'dist');
// Original geometry is the preservation contract, not a copy of the new implementation.
const baseline = execFileSync('git', ['show', 'a6d4bec:index.html'], {cwd:repo});

(async () => {
  const server = http.createServer((req, res) => {
    const url = req.url.split('?')[0];
    const file = path.join(root, url.replace(/^\/baseline/, '') === '/' ? 'index.html' : url.replace(/^\/baseline/, ''));
    try {
      res.setHeader('Content-Type', /\.(js|mjs)$/.test(file) ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html');
      res.end(url === '/baseline/' ? baseline : fs.readFileSync(file));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  const geometry = page => page.evaluate(() => ({
    land:document.querySelector('.world-ground').getAttribute('d'),
    road:document.querySelector('.world-road').getAttribute('d'),
    props:document.querySelectorAll('.world-prop').length,
    checkpoints:[...document.querySelectorAll('.map-checkpoint')].map(n => [n.getAttribute('transform'), n.getAttribute('data-checkpoint'), n.getAttribute('aria-label')]),
    name:document.getElementById('island-title').textContent,
    progress:JSON.stringify({progress, learner, routine})
  }));
  try {
    browser = await chromium.launch({headless:true, executablePath:'/usr/bin/chromium', args:['--no-sandbox']});
    const context = await browser.newContext({viewport:{width:1440,height:1100}, reducedMotion:'no-preference'});
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', {get:() => 8});
      Object.defineProperty(navigator, 'deviceMemory', {get:() => 8});
      // A retired manual-pause preference must not leave the map stuck after upgrade.
      localStorage.setItem('missao-escola-island-motion', 'paused');
    });
    const original = await context.newPage(), page = await context.newPage(), errors = [];
    page.setDefaultTimeout(12000);
    page.setDefaultNavigationTimeout(12000);
    page.on('pageerror', e => errors.push(e.message));
    await original.goto(origin + '/baseline/');
    await original.evaluate(()=>navigate('jornada'));
    await page.goto(origin + '/');
    await page.locator('#page-inicio [data-go="jornada"]').click();
    await page.locator('#map-art').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.journey-map').dataset.lifeState === 'running');
    assert.equal(await page.locator('.journey-map').getAttribute('data-life-detail'), 'full');
    assert.equal(await page.locator('.map-motion-controls,.map-motion-toggle').count(), 0);
    const kinds = ['garden','forest','crystal','moon','mountain','stars'], observations = [];
    fs.mkdirSync('/tmp/missao-islands', {recursive:true});

    for (let i = 0; i < kinds.length; i++) {
      await original.locator(`[data-island="${i}"]`).click();
      await page.locator(`[data-island="${i}"]`).click();
      await page.locator('#map-art').scrollIntoViewIfNeeded();
      assert.deepEqual(await geometry(page), await geometry(original));
      assert.equal(await page.locator('#map-art > svg').getAttribute('data-life-kind'), kinds[i]);
      const info = await page.evaluate(() => {
        const svg = document.querySelector('#map-art svg'), island = svg.querySelector('.world-island');
        const moving = [...svg.querySelectorAll('*')].filter(n => getComputedStyle(n).animationName !== 'none');
        const descendants = [...island.querySelectorAll('.map-checkpoint,.world-props,.world-traveler,.world-ground,.world-road')];
        return {
          duration:getComputedStyle(island).animationDuration,
          delay:getComputedStyle(island).animationDelay,
          checkpoints:island.querySelectorAll('.map-checkpoint').length,
          animals:island.querySelectorAll('.life-animal').length,
          animated:moving.length,
          decorative:[...svg.querySelectorAll('.life-decoration')].every(n => n.getAttribute('aria-hidden') === 'true' && getComputedStyle(n).pointerEvents === 'none'),
          grouped:descendants.length >= 10 && descendants.every(n => n.closest('.world-island') === island)
        };
      });
      assert.equal(info.checkpoints, 7);
      assert.equal(info.animals,2);
      assert.ok(info.animated<=16, JSON.stringify(info));
      const species=await page.locator('.life-animal').evaluateAll(animals=>animals.map(n=>n.dataset.species));
      assert.ok(species.every(Boolean));
      observations.push({...info,species});
      const motion=await page.locator('.life-animal').evaluateAll(animals=>animals.map(n=>{
        const part=n.querySelector('.life-rest,.life-flight');
        const animation=part.getAnimations()[0];
        animation.pause();
        const frame=t=>{
          animation.currentTime=t*animation.effect.getTiming().duration;
          return getComputedStyle(part).transform;
        };
        const moves=frame(0)!==frame(.33);
        animation.play();
        return moves;
      }));
      assert.deepEqual(motion,[true,true]);
      assert.ok(info.decorative && info.grouped);
      assert.ok(parseFloat(info.duration) >= 5 && parseFloat(info.duration) <= 9);

      await page.locator('.journey-map').screenshot({path:`/tmp/missao-islands/${kinds[i]}-light.png`,animations:'disabled'});
    }
    assert.equal(new Set(observations.flatMap(x=>x.species)).size,12);
    assert.equal(new Set(observations.map(x => x.delay)).size, 6);
    assert.equal(new Set(observations.map(x => x.duration)).size, 6);
    console.log('PASS all six island names, silhouettes, scenery, paths, checkpoints and educational state preserved');
    console.log('PASS individualized decoration, 5–9s floating cycles, distinct phases and bounded animation count', observations);

    // Freeze the shared float at two instants and compare actual screen movement.
    await page.locator('[data-island="0"]').click();
    const alignment = await page.evaluate(() => {
      const island = document.querySelector('.world-island');
      const animation = island.getAnimations()[0]; animation.pause();
      const nodes = [document.querySelector('.world-ground'), document.querySelector('.world-props'), document.querySelector('.map-checkpoint'), document.querySelector('.world-traveler')];
      const positions = () => nodes.map(n => n.getScreenCTM().f);
      animation.currentTime = 0; const start = positions();
      animation.currentTime = animation.effect.getTiming().duration / 2; const peak = positions();
      animation.play();
      return peak.map((v, i) => v - start[i]);
    });
    assert.ok(Math.abs(alignment[0]) > 1);
    assert.ok(alignment.every(y => Math.abs(y - alignment[0]) < .01));
    // Mouse hit testing on the moving checkpoint (no forced click) and keyboard activation.
    const box = await page.locator('.map-checkpoint').nth(3).boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.locator('#info-dialog').waitFor({state:'visible'});
    assert.match(await page.locator('#dialog-content').innerText(), /150 XP/);
    await page.keyboard.press('Escape');
    await page.locator('.map-checkpoint').nth(2).focus(); await page.keyboard.press('Enter');
    assert.match(await page.locator('#dialog-content').innerText(), /100 XP/); await page.keyboard.press('Escape');
    await page.locator('.map-checkpoint').nth(1).focus(); await page.keyboard.press('Space');
    assert.match(await page.locator('#dialog-content').innerText(), /50 XP/); await page.keyboard.press('Escape');
    console.log('PASS shared screen displacement and moving hit targets; keyboard Enter/Space still open checkpoints');

    const animationsPaused = () => page.evaluate(() => [...document.querySelectorAll('#map-art *')].every(n => getComputedStyle(n).animationName === 'none' || getComputedStyle(n).animationPlayState === 'paused'));
    await page.reload();
    await page.locator('#app-splash').waitFor({state:'detached'});
    await page.locator('#map-art').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.journey-map').dataset.lifeState === 'running');
    const cdp = await context.newCDPSession(page);
    // Measure steady animation after navigation, font loading and page entrance.
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.allSettled(document.querySelector('#page-jornada').getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    await cdp.send('Performance.enable');
    await cdp.send('Emulation.setCPUThrottlingRate', {rate:4});
    const sample = async () => {
      const read = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name,m.value]));
      const before = await read(); await page.waitForTimeout(2000); const after = await read();
      return Object.fromEntries(['TaskDuration','ScriptDuration','LayoutCount','RecalcStyleCount'].map(k => [k,after[k]-before[k]]));
    };
    // A controlled browser comparison, not a claim about real low-end hardware.
    const running = await sample();
    await page.emulateMedia({reducedMotion:'reduce'});
    const reducedMetrics = await sample();
    await page.emulateMedia({reducedMotion:'no-preference'});
    await cdp.send('Emulation.setCPUThrottlingRate', {rate:1});
    fs.writeFileSync('/tmp/missao-islands/performance.json', JSON.stringify({windowSeconds:2,cpuThrottle:4,running,reduced:reducedMetrics},null,2));
    assert.equal(running.LayoutCount, 0, 'Decorative animation must not recalculate layout');
    console.log('PASS no layout recalculation during animation; 4x CPU throttling measurements', {running,reduced:reducedMetrics});
    await page.locator('.side-nav [data-page="aprendizagem"]').click();
    await page.waitForFunction(() => document.querySelector('.journey-map').dataset.lifeState === 'hidden');
    assert.ok(await animationsPaused());
    await page.locator('.side-nav [data-page="jornada"]').click();
    await page.locator('#map-art').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.journey-map').dataset.lifeState === 'running');
    // The journey is shorter now; use a short viewport so the entire map can leave it.
    await page.setViewportSize({width:1440,height:250});
    await page.evaluate(() => window.scrollTo({top:document.body.scrollHeight, behavior:'instant'}));
    assert.ok(await page.evaluate(()=>document.getElementById('map-art').getBoundingClientRect().bottom<=0));
    await page.waitForFunction(() => document.querySelector('.journey-map').dataset.lifeState === 'hidden');
    console.log('PASS no manual-pause control or stale preference; stop on navigation and offscreen, resume on return');

    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(() => document.querySelector('.journey-map').dataset.lifeState === 'reduced');
    assert.equal(await page.evaluate(() => document.querySelector('#map-art').getAnimations({subtree:true}).length), 0);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.setViewportSize({width:390,height:844});
    await page.locator('#map-art').scrollIntoViewIfNeeded();
    assert.equal(await page.locator('.journey-map').getAttribute('data-life-detail'), 'compact');
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.life-secondary')].every(n => getComputedStyle(n).display === 'none')));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    for (let i=kinds.length-1;i>=0;i--){
      await page.locator(`[data-island="${i}"]`).click();
      const fits=await page.evaluate(()=>{
        const svg=document.querySelector('#map-art > svg');
        const bounds=svg.getBoundingClientRect();
        const animals=[...svg.querySelectorAll('.life-animal')];
        const checkpoints=[...svg.querySelectorAll('.map-checkpoint')];
        const animations=svg.getAnimations({subtree:true});
        animations.forEach(a=>a.pause());
        for(let ms=0;ms<9000;ms+=300){
          animations.forEach(a=>a.currentTime=ms);
          const boxes=checkpoints.map(n=>n.getBoundingClientRect());
          for(const animal of animals){
            const b=animal.getBoundingClientRect();
            if(b.width<8 || b.height<8 || b.left<bounds.left || b.right>bounds.right ||
               b.top<bounds.top || b.bottom>bounds.bottom)return false;
            if(boxes.some(c=>b.left<c.right && b.right>c.left && b.top<c.bottom && b.bottom>c.top))return false;
          }
        }
        animations.forEach(a=>a.play());
        return animals.length===2;
      });
      assert.ok(fits,`Animal outside the frame or overlapping a checkpoint on ${kinds[i]}`);
    }
    console.log('PASS both animals remain visible and clear of checkpoints across all six mobile islands');
    await page.locator('.journey-map').screenshot({path:'/tmp/missao-islands/garden-mobile.png'});
    await page.locator('#theme-toggle').click();
    await page.locator('#map-art').scrollIntoViewIfNeeded();
    await page.locator('.journey-map').screenshot({path:'/tmp/missao-islands/garden-dark-mobile.png'});
    console.log('PASS dynamic reduced motion disables all map animation; mobile simplifies scenery with no horizontal overflow');

    const low = await browser.newContext({viewport:{width:1440,height:1000}});
    await low.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', {get:() => 2});
      Object.defineProperty(window, 'localStorage', {get(){throw new DOMException('Blocked', 'SecurityError');}});
    });
    const basic = await low.newPage(); await basic.goto(origin);await basic.locator('#page-inicio [data-go="jornada"]').click();
    assert.equal(await basic.locator('.journey-map').getAttribute('data-life-detail'), 'full');
    await basic.locator('#map-art').scrollIntoViewIfNeeded();
    await basic.waitForFunction(() => document.querySelector('.journey-map').dataset.lifeState === 'running');
    console.log('PASS low CPU hint alone does not reduce effects; animation remains usable when storage is blocked');
    const fallback = await browser.newContext();
    await fallback.addInitScript(() => { delete window.IntersectionObserver; });
    const legacy = await fallback.newPage(); await legacy.goto(origin);await legacy.locator('#page-inicio [data-go="jornada"]').click();
    await legacy.locator('.side-nav [data-page="aprendizagem"]').click();
    await legacy.waitForFunction(() => document.querySelector('.journey-map').dataset.lifeState === 'hidden');
    await legacy.locator('.side-nav [data-page="jornada"]').click();
    await legacy.waitForFunction(() => document.querySelector('.journey-map').dataset.lifeState === 'running');
    console.log('PASS browsers without IntersectionObserver stop and resume on page navigation');
    assert.deepEqual(errors, []);
    console.log('PASS no uncaught browser errors. Screenshots: /tmp/missao-islands/');
  } finally { await browser?.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
