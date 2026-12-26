import icons from '../../../assets/icons.json';
import koala from '../../../assets/koala.json';

const INK = '#1A1A1A';
const CREAM = '#F3F1ED';

interface Icon {
  id: string;
  back: string;
  /** Where black lines would be lost. */
  tree?: string;
}

/** An app icon as an SVG picture. The launcher icons on Android are made from the same colors by scripts/make-icons.js. */
export function iconSvg(id: string): string {
  const icon: Icon | undefined = icons.find((i) => i.id === id) ?? icons[0];
  if (!icon) return '';
  const [x, y, rx, ry, turn] = koala.nose;
  const lines = (all: string[], color: string) => all.map((d) => `<path d="${d}" stroke="${color}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" rx="220" fill="${icon.back}"/><g transform="translate(500 500) scale(1.6) translate(-398 -418)" fill="none" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">
${lines(koala.tree, icon.tree ?? INK)}<path d="${koala.body}" fill="${CREAM}"/>${lines([...koala.lines, ...koala.fur], INK)}
${koala.eyes.map(([ex, ey, erx, ery]) => `<ellipse cx="${ex}" cy="${ey}" rx="${erx}" ry="${ery}" fill="${INK}"/>`).join('')}
<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})" fill="${INK}"/></g></svg>`;
}
