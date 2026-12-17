/** Lift the peach dot into a notification, then pop a fresh dot into the mark.
 * The demo uses a corner badge, the widget a translated label on either side. */
export function revealNotification(launcher: HTMLElement, badge: HTMLElement, count = badge) {
  const dot = launcher.querySelector('circle');
  if (!dot?.animate || launcher.matches(':disabled') || dot.getAnimations?.().length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // SVG transforms use the 64-unit viewBox, even when the button is zoomed.
  const from = dot.getBoundingClientRect(), to = count.getBoundingClientRect();
  if (!from.width || !to.width) return;
  // Firefox includes the stroke in the circle bounds. Measure the viewport instead.
  const unit = 64 / launcher.getBoundingClientRect().width;
  const x = (to.x + to.width / 2 - from.x - from.width / 2) * unit;
  const y = (to.y + to.height / 2 - from.y - from.height / 2) * unit;
  // The number stays anchored as the translated label expands around it.
  if (badge !== count) badge.style.transformOrigin = `${count.offsetLeft + count.offsetWidth / 2}px center`;
  const target = `${x}px ${y}px`;
  const lift = dot.animate([
    { translate: '0', scale: '1', easing: 'ease-in-out' },
    { translate: '0 -13px', scale: '1', offset: .33 },
    { translate: '0 -12px', offset: .43, easing: 'ease-in' },
    { translate: `${x * .45}px -24px`, offset: .55, easing: 'ease-out' },
    { translate: target, scale: '1.55', offset: .68 },
    { translate: target, scale: '0', offset: .74 },
    { translate: '0', scale: '0', offset: .75, easing: 'ease-out' },
    { scale: '1.2', offset: .90 }
  ], 1500);
  const appear = badge.animate([
    { opacity: 0, scale: '.7', visibility: 'hidden' }, { opacity: 1, scale: '1.04', visibility: 'visible' }, { scale: '1' }
  ], { delay: 990, duration: 300, fill: 'backwards', easing: 'ease-out' });
  // Let the dot land first. A plain reply indicator has no number to pop.
  const pop = count !== badge && count.animate({ scale: ['0', '1.24', '.94', '1'] },
    { delay: 1060, duration: 330, fill: 'backwards', easing: 'ease-out' });
  return () => { lift.cancel(); appear.cancel(); if (pop) pop.cancel(); };
}
