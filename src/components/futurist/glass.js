/**
 * Pure maths behind GlassSurface, kept out of the component so it can be tested in node.
 *
 * `intensity` (0-100) drives two things that used to be fused: the blur radius of the layer that
 * blurs the backdrop, and the opacity of the tint layer above it. More intensity means more blur and
 * a more transparent tint, because the blur is what keeps text readable over a busy backdrop.
 * Contrast is a floor, not a hope: the tint opacity is never lower than the value at which the text
 * colour still reaches 4.5:1 over the WORST backdrop (pure black or pure white), so no intensity
 * can make the label unreadable.
 */

const TARGET = 4.5;

function channel(hex, i) {
  const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function luminance(hex) {
  return 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
}
export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Linear-sRGB-agnostic blend in sRGB, matching how the browser composites an alpha layer. */
function blend(tint, opacity, backdropByte) {
  return '#' + [0, 1, 2].map((i) => {
    const t = parseInt(tint.slice(1 + i * 2, 3 + i * 2), 16);
    return Math.round(t * opacity + backdropByte * (1 - opacity)).toString(16).padStart(2, '0');
  }).join('');
}

function worstContrast(fg, tint, opacity) {
  return Math.min(contrastRatio(fg, blend(tint, opacity, 0)), contrastRatio(fg, blend(tint, opacity, 255)));
}

/** Smallest opacity (to 0.01) that keeps `fg` at TARGET over both extreme backdrops. */
function contrastFloor(fg, tint) {
  for (let o = 0; o <= 1.0001; o += 0.01) {
    if (worstContrast(fg, tint, o) >= TARGET) return Math.min(1, Math.ceil(o * 100 - 1e-9) / 100);
  }
  return 1;
}

/**
 * @param {number} intensity 0-100
 * @param {{fg: string, tint: string}} colors text colour and tint colour as #rrggbb
 * @returns {{blur: number, opacity: number}} blur radius in px and tint opacity 0-1
 */
export function glassLayers(intensity, {fg, tint}) {
  const i = Number.isFinite(intensity) ? Math.min(100, Math.max(0, intensity)) : 50;
  const t = i / 100;
  const requested = 0.92 - 0.5 * t; /* 0.92 with no blur down to 0.42 at full blur */
  return {blur: Math.round(t * 24), opacity: Math.max(requested, contrastFloor(fg, tint))};
}
