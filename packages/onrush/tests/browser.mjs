import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const secret = 'test-secret-test-secret-test-secret-test-secret-';
const host = 'https://host.example.test';
const api = 'https://tuix.example.test';
const htmx = readFileSync(process.env.HTMX_PATH);
const digest = data => createHash('sha256').update(data).digest('hex');
assert.equal(digest(htmx), 'e484d9171a9db30a39c8f16e3d709d4137f3211c659f8e6125816635033d593f');
const dist = new URL('../../widget/dist/', import.meta.url);
const built = JSON.parse(readFileSync(new URL('manifest.json', dist)));
const directory = built.version + '/' + digest(readFileSync(new URL('tuix.js', dist)));
const temp = mkdtempSync(join(tmpdir(), 'tuix-onrush-'));
let pages;
try {
  execFileSync('cargo', ['test', '--locked', '--test', 'onrush'], {
    env: { ...process.env, TUIX_TEST_DIR: temp, TUIX_API_URL: api, TUIX_PROJECT_KEY: 'onrush-test',
      TUIX_SECRET_KEY: secret, TUIX_ENVIRONMENT: 'local', TUIX_RELEASE: 'demo' }, stdio: 'inherit'
  });
  pages = JSON.parse(readFileSync(join(temp, 'pages.json')));
} finally {
  rmSync(temp, { recursive: true, force: true });
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [], requests = [];
  page.setDefaultTimeout(7500);
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.violations = [];
    document.addEventListener('securitypolicyviolation', event => window.violations.push(event.violatedDirective));
  });
  await page.routeWebSocket('**/widget/socket/**', socket => socket.close());
  let integrity = built.integrity;
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin === host && pathname === '/static/vendor/htmx.min.js') {
      return route.fulfill({ contentType: 'text/javascript', body: htmx });
    }
    if (origin === host && pages[pathname]) {
      const { html, csp } = pages[pathname];
      return route.fulfill({ contentType: 'text/html', headers: { 'content-security-policy': csp }, body: html });
    }
    if (origin !== api) return route.abort();
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, GET, OPTIONS' };
    const json = json => route.fulfill({ headers, json });
    if (route.request().method() === 'OPTIONS') return route.fulfill({ headers });
    requests.push(pathname);
    if (pathname === '/widget/channels/stable.json') {
      return json({ protocol: 1, version: built.version, directory, loader: { integrity, url: '/widget/' + directory + '/tuix.js' } });
    }
    if (pathname.startsWith('/widget/' + directory + '/')) {
      const file = pathname.split('/').pop();
      if (/^[\w.-]+\.(js|woff2)$/.test(file)) return route.fulfill({ headers,
        contentType: file.endsWith('.js') ? 'text/javascript' : 'font/woff2', body: readFileSync(new URL(file, dist)) });
    }
    if (pathname === '/v1/identify') return json({ token: 'test-token' });
    if (pathname === '/v1/config') return json({ enabled: true, telemetry: false, capture: { screenshot: false, console: false, network: false } });
    if (pathname === '/v1/issues') return json({ issues: [], next_before: null });
    if (pathname === '/v1/notifications') return json({ notifications: [] });
    return json({});
  });

  await page.goto(host);
  await page.waitForFunction(() => !!window.htmx);
  const nonce = await page.locator('script[data-tuix-options]').evaluate(tag => tag.nonce);
  assert.deepEqual(requests, []);
  const switchUser = async (path, id, message) => {
    const pending = page.waitForRequest(req => req.method() === 'POST' && req.url() === api + '/v1/identify' && req.postDataJSON().id === id);
    await page.click('#' + path);
    await page.waitForSelector('tuix-widget', { state: 'attached' });
    await page.evaluate(() => window.tuix('open'));
    const req = await pending;
    assert.equal(req.headers()['x-tuix-project'], 'onrush-test');
    assert.equal(req.headers()['x-tuix-environment'], 'local');
    const signature = createHmac('sha256', secret).update(message).digest('hex');
    assert.equal(req.postDataJSON().hash, signature);
    assert.equal(await page.locator('tuix-widget').count(), 1);
    assert.equal(await page.locator('script[integrity]').evaluate(tag => tag.nonce), nonce);
    return req.postDataJSON();
  };
  const alice = await switchUser('alice', '42', '42\nada@example.com');
  assert.equal(alice.email, 'ada@example.com');
  const bob = await switchUser('bob', 'bob', 'v3\nbob\n\nteam\nTeam');
  assert.equal(bob.group_name, 'Team');
  assert.equal(bob.name, 'Bob"><script>alert(1)</script>&');
  assert.equal(requests.filter(path => path.endsWith('stable.json')).length, 1);
  await page.click('#logout');
  await page.waitForSelector('#tuix-onrush, tuix-widget', { state: 'detached' });
  assert.deepEqual(await page.evaluate(() => window.violations), []);

  // A late loader must not resurrect a logged-out user.
  const loader = api + '/widget/' + directory + '/tuix.js';
  const held = Promise.withResolvers();
  await page.route(loader, route => held.resolve(route), { times: 1 });
  await page.goto(host, { waitUntil: 'domcontentloaded' });
  await page.click('#alice');
  const route = await held.promise;
  await page.click('#logout');
  await page.waitForSelector('#tuix-onrush', { state: 'detached' });
  await route.fallback();
  await page.waitForFunction(() => !!window.tuix);
  assert.equal(await page.locator('tuix-widget').count(), 0);

  integrity = 'sha384-' + 'A'.repeat(64);
  const rejected = page.waitForResponse(loader);
  await page.goto(host + '/alice');
  await rejected;
  await page.waitForSelector('script[integrity]', { state: 'detached' });
  assert.equal(await page.evaluate(() => typeof window.tuix), 'undefined');
  assert.deepEqual(errors, []);
  console.log('Onrush browser checks passed with htmx, the built Tuix widget and a local API fixture.');
} finally {
  await browser.close();
}
