// Card colours. Club is the approved green set; the others follow the same five colours as the Profile preference.
// ramp: how the green background glows are recoloured, from the darkest area to the brightest.
export const THEMES = {
  // Club: dark cards are lime on black (backgrounds recoloured); light cards keep the original green artwork
  club: { accent: '#C8E62B', ink: '#023020', base: '#050505', rgb: '5,5,5', mid: '#3e4b0e', pale: '#dfe9e3', head: '#1a6a42', mute: '#c6c9bd', lmute: '#4f665b', panel: '22,22,22', edge: '#1c1c1c', keepLight: true, ramp: [[4, 4, 4], [18, 21, 6], [70, 86, 14], [200, 230, 43]] },
  pink: { accent: '#ff8fbe', ink: '#3b0a20', base: '#22050f', rgb: '34,5,15', mid: '#a32058', pale: '#f6e1ea', head: '#b3245f', mute: '#e3bfcd', lmute: '#77505f', panel: '52,8,26', edge: '#3d0a1f', ramp: [[34, 5, 15], [112, 20, 60], [214, 56, 122], [255, 160, 202]] },
  ocean: { accent: '#6fd0ff', ink: '#04233f', base: '#02131f', rgb: '2,19,31', mid: '#0f5c99', pale: '#deebf5', head: '#0b4f8a', mute: '#b7cddd', lmute: '#4c6377', panel: '4,32,54', edge: '#06304e', ramp: [[2, 19, 31], [8, 62, 112], [22, 124, 200], [128, 214, 255]] },
  purple: { accent: '#c3a9ff', ink: '#1f0f45', base: '#110823', rgb: '17,8,35', mid: '#5b37a5', pale: '#e9e2f7', head: '#4b2a8c', mute: '#cbbfe2', lmute: '#62577a', panel: '30,14,62', edge: '#26124d', ramp: [[17, 8, 35], [62, 34, 124], [124, 80, 214], [205, 180, 255]] },
  black: { accent: '#f1f1f1', ink: '#111112', base: '#0b0b0c', rgb: '11,11,12', mid: '#3c3c40', pale: '#e6e6e8', head: '#1d1d1f', mute: '#bdbdc2', lmute: '#5d5d63', panel: '26,26,28', edge: '#242427', ramp: [[11, 11, 12], [46, 46, 49], [112, 112, 118], [226, 226, 230]] }
};
export const themeOf = k => THEMES[k] || THEMES.club;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const STOPS = [22, 62, 118, 205], cache = new Map(); // brightness of the green set at each ramp step

// Recolour one background file in the browser, once per colour; returns something an <img> can use
export function themedBg(url, k, light) {
  const T = THEMES[k]; if (!T || !T.ramp || (light && T.keepLight)) return Promise.resolve(url);
  const key = k + '|' + url; if (cache.has(key)) return cache.get(key);
  const p = new Promise((ok, no) => {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.onerror = no;
    im.onload = () => {
      const cv = document.createElement('canvas'), w = cv.width = im.naturalWidth, h = cv.height = im.naturalHeight, x = cv.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, w, h), a = d.data, A = hex(T.accent);
      const L = []; for (let v = 0; v < 256; v++) { let i = 0; while (i < 2 && v > STOPS[i + 1]) i++; const f = (v - STOPS[i]) / (STOPS[i + 1] - STOPS[i]), g = Math.max(-.6, Math.min(1.25, f)); L.push([0, 1, 2].map(c => T.ramp[i][c] + (T.ramp[i + 1][c] - T.ramp[i][c]) * g)); }
      for (let i = 0; i < a.length; i += 4) {
        if (light) { const mx = Math.max(a[i], a[i + 1], a[i + 2]), t = Math.min(1, (mx - Math.min(a[i], a[i + 1], a[i + 2])) / mx / .8) || 0; for (let c = 0; c < 3; c++) a[i + c] = mx * (1 - t) + A[c] * t * mx / 245; }
        else { const q = L[Math.round(.299 * a[i] + .587 * a[i + 1] + .114 * a[i + 2])]; a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; }
      }
      x.putImageData(d, 0, 0); ok(cv.toDataURL('image/jpeg', .9));
    };
    im.src = url;
  }).catch(() => url);
  cache.set(key, p); return p;
}
