import { markPath } from './mark-path';

// Inherit the page’s used color scheme through the host and launcher resets.
// The rest of the widget keeps its own theme. Hosts can still override the ink and edge.
// Use DOM nodes in the SDK so the launcher also works under Trusted Types.
export function launcherMark() {
  return drawMark(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
}

export function drawMark(svg: SVGSVGElement) {
  const ns = svg.namespaceURI;
  svg.setAttribute('overflow', 'visible');
  svg.setAttribute('viewBox', '1 2 64 64');
  svg.setAttribute('width', '48');
  svg.setAttribute('height', '48');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('pointer-events', 'none');
  svg.setAttribute('fill', 'var(--tuix-mark,light-dark(#2b1f37,#efeaff))');
  svg.setAttribute('stroke', 'var(--tuix-edge,light-dark(#fff,#2b1f37))');
  svg.setAttribute('stroke-width', '4');
  svg.setAttribute('paint-order', 'stroke');
  const shape = document.createElementNS(ns, 'path');
  shape.setAttribute('d', markPath);
  const dot = document.createElementNS(ns, 'circle') as SVGCircleElement;
  dot.style.transformBox = 'fill-box';
  dot.style.transformOrigin = 'center';
  dot.setAttribute('cx', '41');
  dot.setAttribute('cy', '27.5');
  dot.setAttribute('r', '6.75');
  dot.setAttribute('fill', '#f0906a');
  svg.append(shape, dot);
  return svg;
}
