// Shareable 4:5 invitation image (1080 x 1350) for an open play or event.
const W = 1080, H = 1350, LIME = '#C8E62B', INK = '#F4F6F5', GREEN = '#023020';

const loadImg = src => new Promise(res => {
  if (!src) return res(null);
  const im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = () => res(im); im.onerror = () => res(null); im.src = src;
});

// brand PNGs are black shapes on transparent: recolor them
function tint(im, color, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, w, h);
  return c;
}

function cover(ctx, im, w, h) {
  const s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
  ctx.drawImage(im, (w - iw) / 2, (h - ih) / 2, iw, ih);
}

function wrap(ctx, text, maxW) {
  const words = text.split(/\s+/), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}

function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

const ICONS = {
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 7v5l3 2',
  pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
};
function icon(ctx, name, x, y, size, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(ICONS[name])); ctx.restore();
}

export async function makeInvite(d) {
  await Promise.all(['800 60px Inter', '600 30px Inter', '500 30px Inter', 'italic 500 60px "Editors Note"'].map(f => document.fonts.load(f).catch(() => {})));
  const [photo, badge, word] = await Promise.all([loadImg(d.photo), loadImg('/brand/badge.png?v=2'), loadImg('/brand/wordmark.png')]);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // background: venue photo, darkened toward the bottom so text stays readable
  ctx.fillStyle = GREEN; ctx.fillRect(0, 0, W, H);
  if (photo) { cover(ctx, photo, W, H); ctx.fillStyle = 'rgba(1,20,13,.35)'; ctx.fillRect(0, 0, W, H); }
  else { const g = ctx.createRadialGradient(W * .2, H * .15, 0, W * .2, H * .15, W * 1.1); g.addColorStop(0, '#0f5a3a'); g.addColorStop(1, '#011a11'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  const g = ctx.createLinearGradient(0, H * .25, 0, H); g.addColorStop(0, 'rgba(1,18,12,0)'); g.addColorStop(.45, 'rgba(1,18,12,.82)'); g.addColorStop(1, 'rgba(1,14,9,.97)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const tg = ctx.createLinearGradient(0, 0, 0, 260); tg.addColorStop(0, 'rgba(1,14,9,.6)'); tg.addColorStop(1, 'rgba(1,14,9,0)');
  ctx.fillStyle = tg; ctx.fillRect(0, 0, W, 260);

  // header: crest + wordmark
  const M = 80;
  if (badge) ctx.drawImage(tint(badge, INK, 384, 463), M, 64, 96, 116);
  if (word) ctx.drawImage(tint(word, INK, 735, 223), M + 120, 84, 250, 76);

  // bottom block, laid out upward from the footer
  let y = H - 84;
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.font = '600 30px Inter'; ctx.fillStyle = LIME; ctx.fillText(d.url.replace(/^https?:\/\//, ''), M, y);
  ctx.font = '500 28px Inter'; ctx.fillStyle = 'rgba(244,246,245,.7)';
  ctx.fillText(d.cta, M, y - 44);
  y -= 110;
  ctx.fillStyle = 'rgba(244,246,245,.18)'; ctx.fillRect(M, y, W - 2 * M, 2);
  y -= 40;

  // stat chips (fee, spots, courts)
  const chips = d.stats.filter(Boolean);
  if (chips.length) {
    const cw = (W - 2 * M - 20 * (chips.length - 1)) / chips.length, ch = 132, cy = y - ch;
    chips.forEach(([big, small], i) => {
      const cx = M + i * (cw + 20);
      rrect(ctx, cx, cy, cw, ch, 28); ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = INK; ctx.font = '800 52px Inter'; ctx.fillText(big, cx + 28, cy + 70);
      ctx.fillStyle = 'rgba(244,246,245,.65)'; ctx.font = '500 26px Inter'; ctx.fillText(small, cx + 28, cy + 108);
    });
    y = cy - 44;
  }

  // venue + time
  ctx.font = '500 34px Inter';
  if (d.venue) { icon(ctx, 'pin', M, y - 30, 36, LIME); ctx.fillStyle = INK; ctx.fillText(fit(ctx, d.venue, W - 2 * M - 56), M + 56, y); y -= 58; }
  if (d.time) { icon(ctx, 'clock', M, y - 30, 36, LIME); ctx.fillStyle = INK; ctx.fillText(d.time, M + 56, y); y -= 70; }

  // title: as big as fits in 3 lines
  let size = 112, lines;
  for (; size >= 64; size -= 4) { ctx.font = `800 ${size}px Inter`; lines = wrap(ctx, d.title.toUpperCase(), W - 2 * M); if (lines.length <= 3) break; }
  const lh = size * .98;
  ctx.fillStyle = INK;
  for (let i = lines.length - 1; i >= 0; i--) { ctx.fillText(lines[i], M, y); y -= lh; }
  y -= 4;

  // date in the club's script, then the kind tag
  ctx.font = 'italic 500 60px "Editors Note"'; ctx.fillStyle = LIME; ctx.fillText(d.date, M, y); y -= 84;
  // measure with the same letter spacing we draw with, then center the label in the pill
  const tag = d.kind.toUpperCase(), ls = 2;
  ctx.font = '700 24px Inter'; ctx.letterSpacing = ls + 'px';
  const tw = ctx.measureText(tag).width - ls, pw = tw + 44, ph = 48, py = y - 32;
  rrect(ctx, M, py, pw, ph, ph / 2); ctx.fillStyle = LIME; ctx.fill();
  ctx.fillStyle = GREEN; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(tag, M + pw / 2 + ls / 2, py + ph / 2 + 1);
  ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

  return new Promise(res => c.toBlob(res, 'image/png'));
}

function fit(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  while (text.length > 1 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1);
  return text + '…';
}
