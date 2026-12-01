// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('../src/core', () => ({ mount: vi.fn(() => ({ open: vi.fn(), close: vi.fn(), destroy: vi.fn(), reportError: vi.fn() })) }));
import { tuix } from '../src/index';
const stopped = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'focusin', 'focusout'];
const kept = ['pointermove', 'pointerover', 'mouseover'];
let listener: ((event: Event) => void) | undefined;
afterEach(() => {
  tuix.destroy();
  for (const type of [...stopped, ...kept]) { document.removeEventListener(type, listener!); window.removeEventListener(type, listener!); document.removeEventListener(type, listener!, true); }
  document.body.replaceChildren(); vi.restoreAllMocks();
});

it('keeps presses and focus in the widget from page listeners, as a modal that closes on an outside press would see them', () => {
  let root!: ShadowRoot; const attach = Element.prototype.attachShadow;
  vi.spyOn(Element.prototype, 'attachShadow').mockImplementation(function(this: Element, options) { root = attach.call(this, options); return root; });
  const bubbled: string[] = [], captured: string[] = [];
  listener = event => bubbled.push(event.type);
  for (const type of [...stopped, ...kept]) { document.addEventListener(type, listener); window.addEventListener(type, listener); }
  const capture = (event: Event) => captured.push(event.type);
  for (const type of stopped) document.addEventListener(type, capture, true);
  tuix.init({ project: 'presses' }); tuix.identify({ id: 'a', name: 'A' });
  const launcher = root.querySelector('#tuix-launcher')!;
  const send = (target: Element, type: string) => target.dispatchEvent(new Event(type, { bubbles: true, composed: true, cancelable: true }));
  for (const type of stopped) send(launcher, type);
  for (const type of stopped) send(root.querySelector('#tuix-settings-toggle') ?? launcher, type);
  expect(bubbled).toEqual([]);
  // Capture-phase page listeners run before the shadow root and cannot be stopped.
  expect([...new Set(captured)]).toEqual(stopped);
  // The widget's own listeners on its elements still run.
  const own = vi.fn(); launcher.addEventListener('click', own); send(launcher, 'click'); expect(own).toHaveBeenCalledOnce();
  // Moves and hovers still reach the document: the settings flyout follows the pointer there.
  for (const type of kept) send(launcher, type);
  expect(bubbled.filter(type => kept.includes(type)).length).toBe(kept.length * 2);
  // Presses on the page itself are untouched.
  bubbled.length = 0; const page = document.createElement('button'); document.body.append(page);
  for (const type of stopped) send(page, type);
  expect(bubbled).toEqual(stopped.flatMap(type => [type, type]));
  for (const type of stopped) document.removeEventListener(type, capture, true);
});

it('lets a release through when its press began on the page, so a page drag that ends over the widget ends', () => {
  let root!: ShadowRoot; const attach = Element.prototype.attachShadow;
  vi.spyOn(Element.prototype, 'attachShadow').mockImplementation(function(this: Element, options) { root = attach.call(this, options); return root; });
  const seen: string[] = [];
  listener = event => seen.push(event.type);
  for (const type of ['pointerup', 'mouseup']) document.addEventListener(type, listener);
  tuix.init({ project: 'presses' }); tuix.identify({ id: 'a', name: 'A' });
  const launcher = root.querySelector('#tuix-launcher')!, page = document.createElement('button'); document.body.append(page);
  const send = (target: Element, type: string) => target.dispatchEvent(new Event(type, { bubbles: true, composed: true, cancelable: true }));
  // Pressed on the page, released over the launcher: the page sees both releases.
  send(page, 'pointerdown'); send(page, 'mousedown'); send(launcher, 'pointerup'); send(launcher, 'mouseup');
  expect(seen).toEqual(['pointerup', 'mouseup']);
  // Pressed in the widget, released in the widget: the page sees neither half of the click.
  seen.length = 0; send(launcher, 'pointerdown'); send(launcher, 'mousedown'); send(launcher, 'pointerup'); send(launcher, 'mouseup');
  expect(seen).toEqual([]);
  // A press in the widget that was released elsewhere does not make the next press outside count as inside.
  send(launcher, 'pointerdown'); send(launcher, 'mousedown'); send(page, 'pointerup'); send(page, 'mouseup'); seen.length = 0;
  send(page, 'pointerdown'); send(page, 'mousedown'); send(launcher, 'pointerup'); send(launcher, 'mouseup');
  expect(seen).toEqual(['pointerup', 'mouseup']);
  for (const type of ['pointerup', 'mouseup']) document.removeEventListener(type, listener);
});

it('press tracking survives the host being out of the page and ends with the widget', async () => {
  const { isolatePresses } = await import('../src/keys');
  const host = document.createElement('div'), root = host.attachShadow({ mode: 'open' }), inner = document.createElement('button'), page = document.createElement('p');
  root.append(inner); document.body.append(host, page);
  const stop = isolatePresses(root), seen: string[] = [], listener = (event: Event) => seen.push(event.type);
  document.addEventListener('pointerup', listener);
  const send = (target: Element, type: string) => target.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
  // A press in the widget, then the host leaves the page (its dialog was removed) and the page is pressed meanwhile.
  send(inner, 'pointerdown'); host.remove(); send(page, 'pointerdown'); document.body.append(host);
  // The page drag that follows still ends over the widget.
  send(page, 'pointerdown'); send(inner, 'pointerup');
  expect(seen).toEqual(['pointerup']);
  // And a widget click is still kept from the page.
  seen.length = 0; send(inner, 'pointerdown'); send(inner, 'pointerup');
  expect(seen).toEqual([]);
  // After cleanup nothing tracks presses: the flag keeps its last value (inside).
  stop(); send(page, 'pointerdown'); send(inner, 'pointerup');
  expect(seen).toEqual([]);
  document.removeEventListener('pointerup', listener); host.remove(); page.remove();
});
