// Inside Out club sticker pack (original artwork), animated with CSS (see "animated stickers" in style.css).
// Each sticker is an SVG string; parts carry class names that the animations target.
const G = '#023020', L = '#C8E62B', W = '#FEFEFE', K = '#111', P = '#DA5276', B = '#F4E3EA';
const holes = `<g fill="#9fbd16" opacity=".55"><circle cx="38" cy="30" r="5"/><circle cx="82" cy="34" r="5"/><circle cx="26" cy="62" r="5"/><circle cx="94" cy="66" r="5"/><circle cx="44" cy="96" r="5"/><circle cx="80" cy="94" r="5"/><circle cx="60" cy="20" r="4"/></g>`;
// ball face: shadow stays still, body ("b") moves, extras sit on top
const ball = (id, face, extra = '') => `<svg class="sa s-${id}" viewBox="0 0 120 120"><ellipse class="sh" cx="60" cy="112" rx="38" ry="6" fill="#000" opacity=".14"/><g class="b"><circle cx="60" cy="58" r="52" fill="${L}" stroke="${G}" stroke-width="4"/>${holes}<g class="f">${face}</g></g>${extra}</svg>`;
const eyes = `<g class="eye"><circle cx="45" cy="52" r="6" fill="${K}"/><circle cx="75" cy="52" r="6" fill="${K}"/><circle cx="47" cy="50" r="2" fill="#fff"/><circle cx="77" cy="50" r="2" fill="#fff"/></g>`;
const badge = (id, txt, bg, fg, size = 30, rot = -6, extra = '') => `<svg class="sa s-${id} bdg" viewBox="0 0 160 120"><g class="b"><g transform="rotate(${rot} 80 60)"><rect x="10" y="30" width="140" height="68" rx="20" fill="#000" opacity=".15"/><rect x="10" y="26" width="140" height="68" rx="20" fill="${bg}" stroke="${G}" stroke-width="4"/><text x="80" y="${60 + size * .36}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="${size}" fill="${fg}" letter-spacing="-1">${txt}</text>${extra}</g></g></svg>`;
// pickleball paddle: squared-off face with rounded corners, long wrapped handle
const paddle = (cls, x, y, r, c) => `<g class="${cls}"><g transform="translate(${x} ${y}) rotate(${r})"><rect x="-6" y="22" width="12" height="34" rx="4" fill="${G}"/><path d="M-6 30h12M-6 38h12M-6 46h12" stroke="#0b5136" stroke-width="2"/><rect x="-21" y="-34" width="42" height="58" rx="15" fill="${c}" stroke="${G}" stroke-width="4"/><rect x="-14" y="-27" width="28" height="44" rx="10" fill="none" stroke="${G}" stroke-width="1.5" opacity=".35"/></g></g>`;
const star = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -14 l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z"/>`;

export const STICKERS = {
  happy: ball('happy', `${eyes}<path d="M42 70 Q60 86 78 70" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><circle cx="36" cy="68" r="6" fill="${P}" opacity=".35"/><circle cx="84" cy="68" r="6" fill="${P}" opacity=".35"/>`),
  laugh: ball('laugh', `<path d="M38 52 l8-6 8 6M66 52 l8-6 8 6" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g class="mo"><path d="M40 64 h40 a20 20 0 0 1 -40 0z" fill="${K}"/><path d="M48 76 a12 8 0 0 1 24 0" fill="${P}"/></g>`,
    `<g class="tl" fill="#4fb3ff"><path d="M22 44 q-6 10 0 14 q6-4 0-14z"/><path d="M98 44 q-6 10 0 14 q6-4 0-14z"/></g>`),
  cry: ball('cry', `<path d="M38 50 q7-6 14 0M68 50 q7-6 14 0" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M42 78 Q60 66 78 78" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`,
    `<g fill="#4fb3ff"><path class="tr t1" d="M44 56 q-6 14 0 20 q6-6 0-20z"/><path class="tr t2" d="M76 56 q-6 14 0 20 q6-6 0-20z"/></g>`),
  angry: ball('angry', `<path d="M36 40 l18 8M84 40 l-18 8" stroke="${K}" stroke-width="6" stroke-linecap="round"/>${eyes}<path d="M44 80 Q60 68 76 80" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><circle class="red" cx="60" cy="58" r="52" fill="#ff3b30" opacity=".12"/>`,
    `<g class="steam" fill="none" stroke="#9aa" stroke-width="4" stroke-linecap="round"><path d="M18 26 q6-6 0-12 q-6-6 0-12"/><path d="M102 26 q6-6 0-12 q-6-6 0-12"/></g>`),
  cool: ball('cool', `<g class="shades"><path d="M30 46 h60 v6 c0 12-8 16-16 16 s-12-6-14-12 c-2 6-6 12-14 12 s-16-4-16-16z" fill="${K}"/><path class="gl" d="M38 52 l10-4M70 52 l10-4" stroke="#fff" stroke-width="3" opacity=".6"/></g><path d="M46 80 Q60 88 74 78" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`),
  love: ball('love', `<g class="hrt"><path d="M45 54 c-12-8-10-20 0-16 c10-4 12 8 0 16z" fill="${P}"/></g><g class="hrt h2"><path d="M75 54 c-12-8-10-20 0-16 c10-4 12 8 0 16z" fill="${P}"/></g><path d="M42 72 Q60 88 78 72" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/>`,
    `<g class="fly" fill="${P}"><path d="M98 30 c-6-4-5-10 0-8 c5-2 6 4 0 8z"/></g>`),
  shock: ball('shock', `${eyes}<ellipse class="mo" cx="60" cy="78" rx="9" ry="12" fill="${K}"/><path d="M36 38 q8-6 16-2M84 38 q-8-6-16-2" fill="none" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`,
    `<g class="pop" fill="none" stroke="${G}" stroke-width="4" stroke-linecap="round"><path d="M10 30 l10 6M8 52 h11M110 30 l-10 6M112 52 h-11"/></g>`),
  sleepy: ball('sleepy', `<path d="M38 54 q7 6 14 0M68 54 q7 6 14 0" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><circle class="mo" cx="60" cy="76" r="5" fill="${K}"/>`,
    `<g font-family="Inter,sans-serif" font-weight="900" fill="${G}"><text class="z z1" x="86" y="34" font-size="18">z</text><text class="z z2" x="96" y="22" font-size="14">z</text><text class="z z3" x="104" y="12" font-size="11">z</text></g>`),
  dink: badge('dink', 'DINK!', L, G, 38),
  gg: badge('gg', 'GG', G, L, 48, 4),
  nice: badge('nice', 'NICE SHOT!', W, G, 24, -4),
  kitchen: badge('kitchen', 'KITCHEN!', P, W, 28, 5),
  play: badge('play', 'LET’S PLAY', G, W, 25, -3),
  winner: badge('winner', 'WINNER', L, G, 30, 3, `<g class="st" fill="${G}" stroke="${W}" stroke-width="2">${star(134, 24)}</g>`),
  highfive: `<svg class="sa s-highfive" viewBox="0 0 140 120">${paddle('pl', 50, 62, -24, L)}${paddle('pr', 90, 62, 24, B)}<g class="burst" fill="${G}">${star(70, 14, .9)}</g><g class="bl"><circle cx="70" cy="36" r="9" fill="${L}" stroke="${G}" stroke-width="3"/><g fill="#8fa617"><circle cx="67" cy="33" r="1.6"/><circle cx="73" cy="34" r="1.6"/><circle cx="68" cy="39" r="1.6"/><circle cx="73" cy="39.5" r="1.6"/></g></g></svg>`,
  club: `<svg class="sa s-club" viewBox="0 0 120 120"><defs><clipPath id="clubclip"><circle cx="60" cy="58" r="52"/></clipPath><linearGradient id="clubshine" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><ellipse class="sh" cx="60" cy="114" rx="40" ry="5" fill="#000" opacity=".14"/><g class="b"><circle cx="60" cy="58" r="54" fill="${W}" stroke="${G}" stroke-width="4"/><image href="/brand/badge-green.png?v=2" x="28" y="20" width="64" height="76"/><g clip-path="url(#clubclip)"><rect class="shine" x="-60" y="0" width="40" height="120" fill="url(#clubshine)" transform="skewX(-20)"/></g></g></svg>`
};
export const STICKER_IDS = Object.keys(STICKERS);
