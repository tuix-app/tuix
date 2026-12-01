// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { keepOnTop } from '../src/layer';
// jsdom has neither the popover API nor :modal and :popover-open: stand-ins read the data attributes the tests set.
const modal = (dialog: Element, on = true) => dialog.toggleAttribute('data-modal', on);
let host: HTMLElement, root: ShadowRoot, stop: (() => void) | undefined, shows: string[];
const mount = () => { stop = keepOnTop(host, root); };
const dialog = () => { const node = document.createElement('dialog'); document.body.append(node); return node; };
beforeEach(() => {
  vi.useFakeTimers(); shows = [];
  vi.stubGlobal('CSS', { supports: () => true });
  const matches = Element.prototype.matches;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function(this: Element, selector: string) { return selector == ':modal' ? this.hasAttribute('data-modal') : selector == ':popover-open' ? this.hasAttribute('data-open') : matches.call(this, selector); });
  vi.spyOn(Document.prototype, 'querySelectorAll').mockImplementation(function(this: Document, selector: string) {
    return selector == 'dialog:modal,:popover-open' ? document.querySelectorAll('[data-modal],[data-open]') : Element.prototype.querySelectorAll.call(this.documentElement, selector);
  } as typeof Document.prototype.querySelectorAll);
  (HTMLElement.prototype as unknown as { showPopover: () => void }).showPopover = function(this: HTMLElement) { shows.push('show'); this.setAttribute('data-open', ''); };
  (HTMLElement.prototype as unknown as { hidePopover: () => void }).hidePopover = function(this: HTMLElement) { shows.push('hide'); this.removeAttribute('data-open'); };
  host = document.createElement('tuix-widget'); root = host.attachShadow({ mode: 'open' }); document.body.append(host);
});
afterEach(() => {
  stop?.(); stop = undefined; vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
  delete (HTMLElement.prototype as unknown as { showPopover?: unknown }).showPopover; delete (HTMLElement.prototype as unknown as { hidePopover?: unknown }).hidePopover;
  document.body.replaceChildren();
});

it('does nothing while the page has no modal, and where the browser lacks the popover API', async () => {
  mount(); await vi.advanceTimersByTimeAsync(1000);
  expect(host.parentElement).toBe(document.body); expect(host.hasAttribute('popover')).toBe(false); expect(shows).toEqual([]);
  stop?.(); vi.stubGlobal('CSS', { supports: () => false });
  const modalDialog = dialog(); stop = keepOnTop(host, root); modal(modalDialog); await vi.advanceTimersByTimeAsync(1000);
  expect(host.parentElement).toBe(document.body);
});

it('moves into an opening modal dialog, goes to the top layer, and returns to the body when it closes', async () => {
  const one = dialog(); mount(); modal(one);
  // Older dialogs fire nothing when they open: the timer finds them.
  await vi.advanceTimersByTimeAsync(300);
  expect(host.parentElement).toBe(one); expect(host.getAttribute('popover')).toBe('manual'); expect(host.hasAttribute('data-open')).toBe(true);
  modal(one, false); one.dispatchEvent(new Event('close'));
  expect(host.parentElement).toBe(document.body); expect(host.hasAttribute('popover')).toBe(false); expect(host.hasAttribute('data-open')).toBe(false);
});

it('finds a dialog that was already open when it mounts', () => {
  const one = dialog(); modal(one); mount();
  expect(host.parentElement).toBe(one); expect(host.hasAttribute('data-open')).toBe(true);
});

it('keeps its state in the move: the same shadow tree and its field', async () => {
  const field = document.createElement('textarea'); field.value = 'typed'; root.append(field);
  const one = dialog(); mount(); modal(one); await vi.advanceTimersByTimeAsync(300);
  expect(root.querySelector('textarea')).toBe(field); expect(field.value).toBe('typed'); expect(host.isConnected).toBe(true);
});

it('returns to the body when its dialog is closed without an event, removed, or emptied', async () => {
  const one = dialog(); mount(); modal(one); await vi.advanceTimersByTimeAsync(300);
  expect(host.parentElement).toBe(one);
  modal(one, false); await vi.advanceTimersByTimeAsync(300);
  expect(host.parentElement).toBe(document.body);
  modal(one); await vi.advanceTimersByTimeAsync(300); expect(host.parentElement).toBe(one);
  one.remove(); await vi.advanceTimersByTimeAsync(300);
  expect(host.parentElement).toBe(document.body); expect(host.hasAttribute('popover')).toBe(false);
  // Contents replaced: the host is detached with them, and the still-open dialog takes it back.
  const two = dialog(); modal(two); await vi.advanceTimersByTimeAsync(300); expect(host.parentElement).toBe(two);
  two.replaceChildren(); expect(host.isConnected).toBe(false);
  await vi.advanceTimersByTimeAsync(300);
  expect(host.parentElement).toBe(two); expect(host.isConnected).toBe(true);
});

it('follows the topmost of nested modals, and falls back to the one below', async () => {
  const outer = dialog(), inner = dialog(); mount();
  modal(outer); await vi.advanceTimersByTimeAsync(300); expect(host.parentElement).toBe(outer);
  modal(inner); await vi.advanceTimersByTimeAsync(300); expect(host.parentElement).toBe(inner);
  modal(inner, false); await vi.advanceTimersByTimeAsync(300); expect(host.parentElement).toBe(outer);
});

it('promotes for an open popover without moving, and again when another layer opens so it stays on top', () => {
  mount(); expect(shows).toEqual([]);
  const first = document.createElement('div'); first.setAttribute('popover', 'manual'); document.body.append(first);
  first.setAttribute('data-open', ''); first.dispatchEvent(new Event('toggle'));
  expect(host.parentElement).toBe(document.body); expect(shows).toEqual(['show']);
  const second = document.createElement('div'); second.setAttribute('popover', 'manual'); document.body.append(second);
  second.setAttribute('data-open', ''); second.dispatchEvent(new Event('toggle'));
  expect(shows).toEqual(['show', 'hide', 'show']);
  // Nothing new: no flicker.
  first.dispatchEvent(new Event('toggle')); expect(shows).toEqual(['show', 'hide', 'show']);
  first.removeAttribute('data-open'); second.removeAttribute('data-open'); second.dispatchEvent(new Event('toggle'));
  expect(shows).toEqual(['show', 'hide', 'show', 'hide']); expect(host.hasAttribute('popover')).toBe(false);
  // Its own toggles and a <details> do not set it off.
  const before = vi.spyOn(Document.prototype, 'querySelectorAll').mock.calls.length;
  host.dispatchEvent(new Event('toggle')); document.createElement('details').dispatchEvent(new Event('toggle'));
  expect(vi.spyOn(Document.prototype, 'querySelectorAll').mock.calls.length).toBe(before);
});

it('promotes again when a layer is closed and opened again before the next sync, and only then', () => {
  mount(); const one = dialog(); modal(one); one.dispatchEvent(new Event('toggle'));
  expect(shows).toEqual(['show']); expect(host.parentElement).toBe(one);
  // Ordinary opening reports closed to open, an ordinary toggle of a known layer nothing: no flicker.
  const toggle = (oldState: string, newState: string) => one.dispatchEvent(Object.assign(new Event('toggle'), { oldState, newState }));
  toggle('closed', 'open'); one.dispatchEvent(new Event('toggle')); expect(shows).toEqual(['show']);
  // Closed and opened in one task: the dialog is still open and known, but above the host now. The one coalesced toggle says open to open.
  toggle('open', 'open'); expect(shows).toEqual(['show', 'hide', 'show']);
  expect(host.hasAttribute('data-open')).toBe(true);
  // The host's own toggles from that do not set it off again.
  host.dispatchEvent(Object.assign(new Event('toggle'), { oldState: 'open', newState: 'open' })); expect(shows).toEqual(['show', 'hide', 'show']);
  // The same holds for a popover.
  const pop = document.createElement('div'); pop.setAttribute('popover', 'manual'); document.body.append(pop); pop.setAttribute('data-open', '');
  pop.dispatchEvent(Object.assign(new Event('toggle'), { oldState: 'closed', newState: 'open' })); expect(shows).toEqual(['show', 'hide', 'show', 'hide', 'show']);
  pop.dispatchEvent(Object.assign(new Event('toggle'), { oldState: 'open', newState: 'open' })); expect(shows).toEqual(['show', 'hide', 'show', 'hide', 'show', 'hide', 'show']);
});

it('takes inert and aria-hidden off the host again, but gives up on a page that keeps setting them', async () => {
  mount();
  host.setAttribute('inert', ''); host.setAttribute('aria-hidden', 'true'); await Promise.resolve();
  expect(host.hasAttribute('inert')).toBe(false); expect(host.hasAttribute('aria-hidden')).toBe(false);
  for (let round = 0; round < 40; round++) { host.setAttribute('inert', ''); await Promise.resolve(); }
  expect(host.hasAttribute('inert')).toBe(true);
  await vi.advanceTimersByTimeAsync(1500); host.removeAttribute('inert'); host.setAttribute('aria-hidden', 'true'); await Promise.resolve();
  expect(host.hasAttribute('aria-hidden')).toBe(false);
});

it('stops watching when it is destroyed', async () => {
  const one = dialog(); mount(); stop!(); stop = undefined; modal(one); await vi.advanceTimersByTimeAsync(1000);
  expect(host.parentElement).toBe(document.body);
  host.setAttribute('inert', ''); await Promise.resolve(); expect(host.hasAttribute('inert')).toBe(true);
});

