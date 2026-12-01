import { tokenCss, crisp } from './tokens';
import type { Config, Identity, Core, Summary } from './types';
import { linkedIssue } from './deeplink';
import { markersPinned } from './markers';
import { mountSettings } from './settings';
import { preferenceEvent, cleanFilter, readPreferences, type OpenFilter } from './preferences';
import { recentlyActive } from './states';
import { isolateKeys, isolatePresses } from './keys';
import { keepOnTop } from './layer';
import { Api } from './api';
export { locate, resolve, routeKey } from './locators';
export type { Config, Identity } from './types';
export type { OpenFilter } from './preferences';
export type { LocatorBundle, Resolution } from './locators';
/** The verify prompt as the SDK holds it: a stub that loads the card's code the first time there is something to verify. */
interface Prompt { sync(toVerify: number): void; suppress(): void; destroy(): void }
/** Projects whose prompt has had its say on this page load; a remount (`config`, `identify`) does not bring the card back. */
const quiet = new Set<string>();
let config: Config | undefined, identity: Identity | undefined, host: HTMLElement | undefined;
let root: ShadowRoot | undefined, launcher: HTMLButtonElement | undefined, core: Core | undefined;
let returnFocus: HTMLElement | undefined;
let loading: Promise<void> | undefined, generation = 0, opened = false, layer: (() => void) | undefined, presses: (() => void) | undefined;
/** True while Settings hides a composer: the core then reports its panel hidden, which is not a close. */
let suspending = false;
/** Settings hides a visible composer (kept in memory) or closes any other feedback panel. */
const closeForSettings = () => {
  if (!opened) return false;
  let hidden = false;
  suspending = true;
  try { hidden = !!core?.suspend?.(); } finally { suspending = false; }
  if (!hidden) tuix.close();
  return true;
};
let activationStarted: number | undefined;
let mode: 'reports' | 'comment' = 'reports';
let openFilter: OpenFilter | undefined;
let settings: ReturnType<typeof mountSettings> | undefined;
/** The "does it work now?" card beside the launcher, and the report Check it should open once the core is in. */
let prompt: Prompt | undefined;
let pendingIssue: string | undefined;
/** One API client per identity: the summary and the core share its token. */
let client: Api | undefined;
let flyoutOpen = false;
let cancelIdle: (() => void) | undefined;
function reportFailure(instance = core) {
  try { instance?.reportError?.(); } catch { /* Reporting must never recurse into the host. */ }
}
function protect(action: () => void) {
  try { action(); } catch { reportFailure(); }
}
function api() { return client ??= new Api(config!, identity!); }
/** Summary requests sent so far; only the latest one paints the capsule. */
let summaries = 0;
/** Counts for the capsule beside the launcher, from the small API client: this never mounts the core. */
function refreshSummary() {
  if (!config || !identity || !settings || config.launcher === false) return;
  const current = generation, target = settings, request = ++summaries;
  try {
    // The same Environment filter as the Reports list the capsule opens (a local session's preference).
    const environments = api().environment === 'local' ? readPreferences(config.project).environment : '';
    // An earlier Environment's counts never land after a newer one's.
    void api().request<Summary>('/me/summary' + (environments ? '?' + new URLSearchParams({ environments }) : '')).then(value => { if (current === generation && request === summaries) { target.summary(value); prompt?.sync(Math.floor(Number(value?.to_verify)) || 0); } }).catch(() => { /* The capsule keeps its last counts. */ });
  } catch { /* An invalid API origin keeps the capsule hidden. */ }
}
function whenIdle(action: () => void): () => void {
  const scope = window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number; cancelIdleCallback?: (handle: number) => void };
  if (typeof scope.requestIdleCallback === 'function') { const handle = scope.requestIdleCallback(action, { timeout: 5000 }); return () => scope.cancelIdleCallback?.(handle); }
  // Older WebKit has no idle callback: wait for the page to load, then let it settle for a second.
  let handle: ReturnType<typeof setTimeout> | undefined;
  const run = () => { handle = setTimeout(action, 1000); };
  if (document.readyState === 'complete') run(); else window.addEventListener('load', run, { once: true });
  return () => { window.removeEventListener('load', run); clearTimeout(handle); };
}
function remove() {
  const retiredCore = core, retiredHost = host, retiredClient = client;
  cancelIdle?.(); cancelIdle = undefined;
  prompt?.destroy(); prompt = undefined; pendingIssue = undefined;
  settings?.destroy(); settings = undefined;
  layer?.(); presses?.(); layer = presses = undefined;
  generation++; core = undefined; host = undefined; root = undefined; launcher = undefined; loading = undefined; opened = false; activationStarted = undefined;
  client = undefined; flyoutOpen = false; openFilter = undefined;
  // Retire authority first; one failed cleanup must not prevent the next cleanup.
  try { retiredCore?.destroy(); } catch { reportFailure(retiredCore); }
  try { retiredClient?.destroy(); } catch { /* Aborting requests cannot fail meaningfully. */ }
  try { retiredHost?.remove(); } catch {
    try { if (retiredHost?.parentNode) retiredHost.parentNode.removeChild(retiredHost); } catch { /* Host DOM may itself be unavailable. */ }
  }
}
function lazyPrompt(shadow: ShadowRoot, button: HTMLButtonElement, options: Config): Prompt {
  const project = options.project, current = generation;
  let real: Prompt | undefined, loadingCard = false, last = 0, gone = false;
  return {
    sync(count) {
      last = count;
      if (gone || quiet.has(project)) return;
      if (real) { real.sync(count); return; }
      if (!(count > 0) || loadingCard) return;
      loadingCard = true;
      void import('./verify-prompt').then(module => {
        if (gone || current !== generation || quiet.has(project)) return;
        real = module.mountVerifyPrompt(shadow, button, options, { api: api(), isOpen: () => opened || flyoutOpen, onCheck: id => void checkIssue(id) });
        real.sync(last);
      }).catch(() => { /* The capsule still counts. */ });
    },
    suppress() { quiet.add(project); real?.suppress(); },
    destroy() { gone = true; real?.destroy(); real = undefined; },
  };
}
function mountLauncher() {
  if (!config || !identity || host || typeof document === 'undefined' || (window as Window & { Shopify?: { designMode?: boolean } }).Shopify?.designMode) return;
  try {
    host = document.createElement('tuix-widget');
    host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;z-index:2147483646!important;pointer-events:none!important;';
    root = host.attachShadow({ mode: 'closed' }); isolateKeys(root); presses = isolatePresses(root);
    const style = document.createElement('style'); if (config.nonce) style.nonce = config.nonce;
    style.textContent = ':host{all:initial}:host::backdrop{display:none!important}[hidden]{display:none!important}' + tokenCss + "#tuix-launcher{all:initial;" + crisp + ";box-sizing:border-box;position:fixed;bottom:calc(16px + env(safe-area-inset-bottom,0px) + var(--tuix-lift,0px));width:44px;height:44px;border-radius:50%;background:var(--tx-surface);color:var(--tx-ink);border:1px solid var(--tx-line-control);cursor:pointer;pointer-events:auto;display:grid;place-items:center;font:600 13px/20px var(--tx-font);letter-spacing:0;transition:background-color .16s var(--tx-ease),border-color .16s var(--tx-ease),color .16s var(--tx-ease)}#tuix-launcher:hover,#tuix-launcher:focus-visible,#tuix-launcher[data-waiting],#tuix-launcher[aria-expanded=true],#tuix-launcher[data-mode=comment]{background:var(--tx-peach);border-color:var(--tx-peach);color:var(--tx-on-peach)}#tuix-launcher:focus-visible{outline:2px solid var(--tx-focus);outline-offset:3px;box-shadow:0 0 0 7px var(--tx-surface)}#tuix-launcher:disabled{cursor:wait}#tuix-launcher[aria-expanded=true],#tuix-launcher[data-mode=comment]{box-shadow:0 0 0 3px var(--tx-pin-ring),0 0 0 5px var(--tx-peach)}@media(prefers-reduced-motion:reduce){#tuix-launcher{transition:none}}";
    launcher = document.createElement('button'); launcher.id = 'tuix-launcher'; launcher.type = 'button'; launcher.setAttribute('aria-label', 'Open tuix feedback');
    launcher.style[config.position === 'bottom-left' ? 'left' : 'right'] = '16px';
    launcher.hidden = config.launcher === false;
    // The product wordmark, not a conversation icon: tuix marks elements, it is not a chat.
    launcher.textContent = 'tuix.';
    launcher.onclick = () => { if (opened) tuix.close(); else void commands.open(undefined, 'comment'); };
    root.append(style, launcher); (document.body ?? document.documentElement).append(host); layer = keepOnTop(host, root);
    settings = mountSettings(root, launcher, config, () => void tuix.open(), () => {
      window.dispatchEvent(new CustomEvent(preferenceEvent));
      if (config && markersPinned(config.project)) void loadCore(false);
    }, {
      beforeOpen: closeForSettings,
      // Settings loads the core without opening the side panel, so updates render in the flyout.
      onVisible: open => { flyoutOpen = open; if (open) prompt?.suppress(); if (core) core.settings?.(open); else if (open) void loadCore(false); },
      onFilter: filter => void openFromLoader(undefined, 'reports', filter),
      onEnvironment: refreshSummary,
    });
    if (config.launcher !== false && config.enabled !== false) {
      prompt = lazyPrompt(root, launcher, config);
      // A deep link or an opening panel already has the person's attention.
      if (config.showPinsOnLoad || linkedIssue()) prompt.suppress();
    }
    if (config.showPinsOnLoad || linkedIssue()) void tuix.open();
    else if (markersPinned(config.project)) void loadCore(false);
    // A returning browser learns its summary once the page is idle; an untouched one stays idle.
    if (config.launcher !== false && recentlyActive(config.project)) cancelIdle = whenIdle(() => { cancelIdle = undefined; refreshSummary(); });
  } catch (error) { remove(); throw error; }
}

/** Mounts the core without opening the panel; a background load keeps the launcher usable and quiet. */
function loadCore(interactive: boolean): Promise<void> | undefined {
  if (core || loading || !root || !launcher || !config || !identity) return loading;
  const current = generation, shadow = root, button = launcher, options = config, user = identity;
  if (interactive) button.disabled = true;
  loading = import('./core').then(module => {
    if (current !== generation) return;
    core = module.mount(shadow, button, options, user, (active, clickedAway) => {
      opened = active; if (active) prompt?.suppress();
      // A composer hidden behind Settings is not closed: focus stays with the flyout and the counts cannot have changed.
      const closed = !active && !suspending;
      // A click on the page put the focus where it wanted it.
      if (closed && !clickedAway) (returnFocus?.isConnected ? returnFocus : button).focus();
      settings?.close();
      settings?.active(active);
      // The summary refreshes whenever the panel closes.
      if (closed) refreshSummary();
    }, opened ? activationStarted : undefined, {
      api: api(),
      updates: options.launcher !== false ? settings?.slot : undefined,
      openSettings: () => { closeForSettings(); settings?.open(); },
      changed: refreshSummary,
      engaged: () => prompt?.suppress(),
    });
    if (flyoutOpen) core.settings?.(true);
    if (opened) { if (pendingIssue) { const id = pendingIssue; pendingIssue = undefined; core.openIssue?.(id); } else if (mode === 'comment') (core.comment ?? core.open)(); else core.open(openFilter); }
    openFilter = undefined;
  }).catch(() => {
    if (current !== generation || !interactive) return;
    reportFailure(); opened = false;
    button.setAttribute('aria-label', options.lang === 'pl' ? 'Nie udało się wczytać uwag. Kliknij, aby ponowić.' : 'Could not load feedback. Click to retry.');
  }).finally(() => { if (current === generation) { button.disabled = false; loading = undefined; } });
  return loading;
}

const commands = {
  init(options: Config) { remove(); config = { ...options }; mountLauncher(); },
  config(options: Partial<Config>) { if (config) { const wasOpen = opened; remove(); config = { ...config, ...options }; mountLauncher(); if (wasOpen) void tuix.open(); } },
  identify(user: Identity | null) { remove(); identity = user ? { ...user } : undefined; mountLauncher(); },
  async open(started?: number, intent: 'reports' | 'comment' = 'reports', filter?: OpenFilter) {
    mountLauncher(); if (!root || !launcher || !config || !identity) return;
    settings?.close(); prompt?.suppress();
    if (!opened) {
      returnFocus = (root.activeElement ? launcher : document.activeElement) as HTMLElement;
      const now = performance.now();
      activationStarted = typeof started === 'number' && Number.isFinite(started) && started >= 0 && started <= now ? started : now;
    }
    opened = true;
    mode = intent;
    openFilter = intent === 'reports' ? cleanFilter(filter) : undefined;
    if (core) { if (intent === 'comment') (core.comment ?? core.open)(); else core.open(openFilter); openFilter = undefined; return; }
    return loadCore(true);
  },
  close() { opened = false; core?.close(); settings?.close(); },
  destroy() { remove(); config = undefined; identity = undefined; },
};

/** Check it on the verify prompt: opens the panel on that report's thread, as its pin does. */
async function checkIssue(id: string) {
  try {
    mountLauncher(); if (!root || !launcher || !config || !identity) return;
    settings?.close();
    if (!opened) { returnFocus = launcher; activationStarted = performance.now(); }
    opened = true; mode = 'reports'; openFilter = undefined;
    if (core) { core.openIssue ? core.openIssue(id) : core.open(); return; }
    pendingIssue = id;
    await loadCore(true);
  } catch { reportFailure(); }
}

/** @internal Preserve the script loader's monotonic activation time (and a queued report filter) across lazy loading. */
export async function openFromLoader(started: unknown, intent: 'reports' | 'comment' = 'reports', filter?: unknown) {
  try { await commands.open(typeof started === 'number' ? started : undefined, intent, cleanFilter(filter)); } catch { reportFailure(); }
}
export function settingsFromLoader() { closeForSettings(); settings?.open(); }

/** Public integration calls never throw into the host, including async activation. */
export const tuix = {
  init: (options: Config) => protect(() => commands.init(options)),
  config: (options: Partial<Config>) => protect(() => commands.config(options)),
  identify: (user: Identity | null) => protect(() => commands.identify(user)),
  /** Opens report browsing; an optional filter sets Pages, Show and Involving first, e.g. `{ show: 'turn', involving: 'me' }`. */
  async open(filter?: OpenFilter) { try { await commands.open(undefined, 'reports', cleanFilter(filter)); } catch { reportFailure(); } },
  close: () => protect(() => commands.close()),
  destroy: () => protect(() => commands.destroy()),
};
