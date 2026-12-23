import icons from '../../../assets/icons.json';
import koala from '../../../assets/koala.json';

const INK = '#1A1A1A';
const CREAM = '#F3F1ED';

/** An app icon as an SVG picture. The launcher icons on Android are made from the same colors by scripts/make-icons.js. */
export function iconSvg(id: string): string {
  const icon = icons.find((i) => i.id === id) ?? icons[0];
  if (!icon) return '';
  const [x, y, rx, ry, turn] = koala.nose;
  const path = (d: string, fill: string, stroke = INK) => `<path d="${d}" fill="${fill}" stroke="${stroke}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" rx="230" fill="${icon.back}"/><g transform="translate(500 500) scale(1.24) translate(-540 -374)" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">
<circle cx="${koala.ring[0]}" cy="${koala.ring[1]}" r="${koala.ring[2]}" fill="none" stroke="${icon.ring}" stroke-width="16"/>
<circle cx="${koala.now[0]}" cy="${koala.now[1]}" r="${koala.now[2]}" fill="${icon.now}" stroke="${INK}"/>
${path(koala.ear, CREAM)}${path(koala.body, CREAM, 'none')}${[...koala.lines, ...koala.fur].map((d) => path(d, 'none')).join('')}
${koala.eyes.map(([ex, ey, erx, ery]) => `<ellipse cx="${ex}" cy="${ey}" rx="${erx}" ry="${ery}" fill="${INK}"/>`).join('')}
<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})" fill="${icon.nose}"/></g></svg>`;
}
