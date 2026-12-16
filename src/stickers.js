// Inside Out club sticker pack (original artwork). Each sticker is an SVG string.
const G = '#023020', L = '#C8E62B', W = '#FEFEFE', K = '#111', P = '#DA5276', B = '#F4E3EA';
const holes = `<g fill="#9fbd16" opacity=".55"><circle cx="38" cy="30" r="5"/><circle cx="82" cy="34" r="5"/><circle cx="26" cy="62" r="5"/><circle cx="94" cy="66" r="5"/><circle cx="44" cy="96" r="5"/><circle cx="80" cy="94" r="5"/><circle cx="60" cy="20" r="4"/></g>`;
const ball = inner => `<svg viewBox="0 0 120 120"><circle cx="60" cy="62" r="52" fill="#000" opacity=".12"/><circle cx="60" cy="58" r="52" fill="${L}" stroke="${G}" stroke-width="4"/>${holes}${inner}</svg>`;
const eyes = `<circle cx="45" cy="52" r="6" fill="${K}"/><circle cx="75" cy="52" r="6" fill="${K}"/><circle cx="47" cy="50" r="2" fill="#fff"/><circle cx="77" cy="50" r="2" fill="#fff"/>`;
const badge = (txt, bg, fg, size = 30, rot = -6, extra = '') => `<svg viewBox="0 0 160 120"><g transform="rotate(${rot} 80 60)"><rect x="10" y="26" width="140" height="68" rx="20" fill="#000" opacity=".15" transform="translate(0 4)"/><rect x="10" y="26" width="140" height="68" rx="20" fill="${bg}" stroke="${G}" stroke-width="4"/><text x="80" y="${60 + size * .36}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="${size}" fill="${fg}" letter-spacing="-1">${txt}</text>${extra}</g></svg>`;
const paddle = (x, y, r, c) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-6" y="18" width="12" height="34" rx="5" fill="${G}"/><ellipse cx="0" cy="0" rx="26" ry="30" fill="${c}" stroke="${G}" stroke-width="4"/></g>`;

export const STICKERS = {
  happy: ball(`${eyes}<path d="M42 70 Q60 86 78 70" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><circle cx="36" cy="68" r="6" fill="${P}" opacity=".35"/><circle cx="84" cy="68" r="6" fill="${P}" opacity=".35"/>`),
  laugh: ball(`<path d="M38 52 l8-6 8 6M66 52 l8-6 8 6" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 64 h40 a20 20 0 0 1 -40 0z" fill="${K}"/><path d="M48 76 a12 8 0 0 1 24 0" fill="${P}"/>`),
  cry: ball(`<path d="M38 50 q7-6 14 0M68 50 q7-6 14 0" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M42 78 Q60 66 78 78" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M44 56 q-6 14 0 20 q6-6 0-20z M76 56 q-6 14 0 20 q6-6 0-20z" fill="#4fb3ff"/>`),
  angry: ball(`<path d="M36 40 l18 8M84 40 l-18 8" stroke="${K}" stroke-width="6" stroke-linecap="round"/>${eyes}<path d="M44 80 Q60 68 76 80" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="58" r="52" fill="#ff3b30" opacity=".12"/>`),
  cool: ball(`<path d="M30 46 h60 v6 c0 12-8 16-16 16 s-12-6-14-12 c-2 6-6 12-14 12 s-16-4-16-16z" fill="${K}"/><path d="M38 52 l10-4M70 52 l10-4" stroke="#fff" stroke-width="3" opacity=".5"/><path d="M46 80 Q60 88 74 78" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`),
  love: ball(`<path d="M45 58 c-12-8-10-20 0-16 c10-4 12 8 0 16z M75 58 c-12-8-10-20 0-16 c10-4 12 8 0 16z" fill="${P}" transform="translate(0 -4)"/><path d="M42 72 Q60 88 78 72" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`),
  shock: ball(`${eyes}<ellipse cx="60" cy="78" rx="9" ry="12" fill="${K}"/><path d="M36 38 q8-6 16-2M84 38 q-8-6-16-2" fill="none" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`),
  sleepy: ball(`<path d="M38 54 q7 6 14 0M68 54 q7 6 14 0" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="76" r="5" fill="${K}"/><text x="88" y="30" font-family="Inter,sans-serif" font-weight="900" font-size="20" fill="${G}">z</text><text x="100" y="16" font-family="Inter,sans-serif" font-weight="900" font-size="14" fill="${G}">z</text>`),
  dink: badge('DINK!', L, G, 38),
  gg: badge('GG', G, L, 48, 4),
  nice: badge('NICE SHOT!', W, G, 24, -4),
  kitchen: badge('KITCHEN!', P, W, 28, 5),
  play: badge('LET’S PLAY', G, W, 25, -3),
  winner: badge('WINNER', L, G, 30, 3, `<path d="M124 14 l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="${G}" stroke="${W}" stroke-width="2"/>`),
  highfive: `<svg viewBox="0 0 140 120">${paddle(52, 54, -28, L)}${paddle(88, 54, 28, B)}<g fill="${G}"><path d="M70 10 l3 10 10 1-8 6 3 10-8-6-8 6 3-10-8-6 10-1z"/></g><circle cx="70" cy="40" r="8" fill="${L}" stroke="${G}" stroke-width="3"/></svg>`,
  club: `<svg viewBox="0 0 120 120"><circle cx="60" cy="62" r="54" fill="#000" opacity=".12"/><circle cx="60" cy="58" r="54" fill="${W}" stroke="${G}" stroke-width="4"/><image href="/brand/badge-green.png" x="30" y="20" width="60" height="71"/><text x="60" y="106" text-anchor="middle" font-family="Inter,sans-serif" font-weight="800" font-size="9" fill="${G}" letter-spacing="1.5">COMPETE &amp; CONNECT</text></svg>`
};
export const STICKER_IDS = Object.keys(STICKERS);
