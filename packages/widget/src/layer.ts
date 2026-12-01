/**
 * Keeps the widget usable on a page with a modal open. A modal `<dialog>` makes everything outside it inert, even a popover in the
 * top layer, so while one is open the host moves into the topmost; and while anything is in the top layer (a modal, an open
 * popover) the host is promoted to the top layer itself (`popover="manual"`), which puts it above the page's own layers and frees it
 * of ancestors with `transform`, `overflow` or `contain`. It is hidden and shown again when another layer opens, to stay on top.
 * Opening shows in `toggle` events (popovers, recent dialogs; captured, because they do not bubble) and `close`. Older dialogs
 * fire nothing when they open, so one timer looks at the live `dialog` collection (empty on most pages) and at the host: it moves
 * back to the body when its dialog is closed, removed or emptied. There is no document-wide observer. Modals inside shadow roots
 * and fullscreen elements are not seen. Modal libraries that mark the host `inert` or `aria-hidden` are undone; a page that sets
 * them again at once is given up on. Where the browser lacks the popover API or `:modal`, nothing happens.
 */
export function keepOnTop(host: HTMLElement, root: ShadowRoot): () => void {
  try { if (typeof host.showPopover != 'function' || !CSS.supports('selector(:modal)') || !CSS.supports('selector(:popover-open)')) return () => {}; } catch { return () => {}; }
  const dialogs = document.getElementsByTagName('dialog'), home = () => document.body ?? document.documentElement;
  let layered: Element[] = [], stack: Element[] = [], count = 0, since = 0;
  // A move or a hide and show can drop the focus inside the shadow tree: put it back.
  const keep = (action: () => void) => {
    const focus = root.activeElement as HTMLElement | null;
    try { action(); } catch { /* Not connected: the next pass tries again. */ }
    if (focus && root.activeElement !== focus) focus.focus({ preventScroll: true });
  };
  const shown = () => host.matches(':popover-open');
  const sync = (again?: unknown) => {
    const open = Array.from(document.querySelectorAll('dialog:modal,:popover-open')).filter(node => node !== host);
    // The topmost modal is the last one seen opening; modals found together count in document order.
    stack = stack.filter(node => open.includes(node));
    for (const node of open) if (node.localName == 'dialog' && !stack.includes(node)) stack.push(node);
    const goal = stack[stack.length - 1] ?? home(), fresh = open.some(node => !layered.includes(node)), moved = host.parentNode != goal || !host.isConnected;
    layered = open;
    // moveBefore keeps focus, animations and open state; append is the fallback.
    if (moved) keep(() => { try { (goal as Element & { moveBefore?: (node: Node, child: null) => void }).moveBefore!(host, null); } catch { goal.append(host); } });
    if (!open.length) { if (host.hasAttribute('popover')) keep(() => { if (shown()) host.hidePopover(); host.removeAttribute('popover'); }); }
    else if (moved || fresh || again || !shown()) keep(() => { if (shown()) host.hidePopover(); host.setAttribute('popover', 'manual'); host.showPopover(); });
  };
  const tick = () => {
    if (document.hidden) return;
    const open = Array.from(dialogs).filter(node => node.matches(':modal'));
    if (open.length != stack.length || open.some(node => !stack.includes(node)) || stack.length && !host.isConnected) sync();
  };
  const safe = <T>(action: (arg: T) => void) => (arg: T) => { try { action(arg); } catch { /* The page's own layers are not ours to break. */ } };
  // A layer closed and opened again before the next sync is not new, yet it is above the host now: the one coalesced toggle says "open" to "open".
  const changed = safe(({ target, oldState, newState }: Event & { oldState?: string; newState?: string }) => { if (target != host && ((target as Element).localName == 'dialog' || (target as Element).hasAttribute?.('popover'))) sync(oldState == 'open' && newState == 'open'); });
  const guard = new MutationObserver(safe(() => {
    const now = Date.now();
    if (now - since > 1000) { since = now; count = 0; }
    if (++count < 20) { host.removeAttribute('inert'); host.removeAttribute('aria-hidden'); }
  }));
  guard.observe(host, { attributes: true, attributeFilter: ['inert', 'aria-hidden'] });
  for (const type of ['toggle', 'close']) document.addEventListener(type, changed, true);
  const timer = setInterval(safe(tick), 250);
  safe(sync)(0);
  return () => { clearInterval(timer); guard.disconnect(); for (const type of ['toggle', 'close']) document.removeEventListener(type, changed, true); };
}
