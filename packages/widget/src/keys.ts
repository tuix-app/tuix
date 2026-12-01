/**
 * Keyboard and editing events in the widget end at its shadow root. Page listeners see them retargeted to the widget's host element, so a host
 * shortcut handler that skips keys typed into inputs (`event.target.closest('input,textarea')`) would take them and may cancel
 * them: a space or "j" typed in a reply, or Space and Enter on the widget's buttons and pins, which then never activate. The page
 * has no use for edits inside the widget: beforeinput handlers can cancel them, and input/composition handlers can run expensive
 * page updates on every keystroke. Native editing and widget handlers still run; only outward bubbling is stopped.
 * Host capture-phase listeners have already run before events reach this boundary.
 * Escape goes on to the page, where the settings flyout and host dialogs close on
 * it; the widget's own document handlers for Escape and Cmd/Ctrl+Enter listen in the capture phase.
 */
export function isolateKeys(root: ShadowRoot) {
  for (const type of ['keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'compositionstart', 'compositionupdate', 'compositionend']) root.addEventListener(type, stop);
}

function stop(event: Event) {
  if ((event as KeyboardEvent).key !== 'Escape') event.stopPropagation();
}

/**
 * Presses and focus in the widget end at its shadow root too. A modal on the page often closes on a press outside it (a document
 * listener on pointerdown, mousedown, click or touchend, as Radix, MUI and Headless UI do) and pulls focus back when it
 * leaves (focusin: Bootstrap, MUI, focus traps); events from the widget reach those listeners retargeted to <tuix-widget>, outside the
 * modal, so using the widget would close the modal or lose the composer's focus. Capture-phase listeners on the page run before
 * the event reaches this boundary and cannot be stopped. Moves and hovers are not stopped: the settings flyout follows
 * the pointer on the document. The widget's own document listeners that must see these events listen in the capture phase
 * (the bubble phase never sees a press inside the widget).
 * A release (pointerup, mouseup) is stopped only when its press began inside the widget. A page drag that ends over the launcher, a
 * pin or the panel must still reach the page's own bubble-phase listeners, or the drag never ends. Where the press began is
 * noted by a window capture listener, which sees every press first. Touches need nothing: touchend goes to the element where the
 * touch began, so it is the widget's own or the page's. A pointer captured by the page is released on the page's element, not ours.
 */
export function isolatePresses(root: ShadowRoot) {
  let inside = false;
  // The listener stays while the host is briefly out of the page (its dialog was removed): the caller takes it off with the widget.
  const began = (event: Event) => { inside = event.composedPath().includes(root.host); }, downs = ['pointerdown', 'mousedown'];
  for (const type of downs) addEventListener(type, began, true);
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'focusin', 'focusout']) root.addEventListener(type, event => { if (inside || !type.endsWith('up')) event.stopPropagation(); });
  return () => { for (const type of downs) removeEventListener(type, began, true); };
}
