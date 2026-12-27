/**
 * Black or white, whichever contrasts more with a hex fill (`#rgb` or `#rrggbb`): at least 4.5:1 on any of them. For
 * text on a brand's raw seed colour, which no colour role of the scheme is made for.
 */
export function crestInk(hex) {
  const short = /^#(.)(.)(.)$/.exec(hex);
  const n = parseInt(short ? short.slice(1).map((c) => c + c).join('') : hex.slice(1), 16);
  const lin = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? '#000000' : '#FFFFFF';
}
