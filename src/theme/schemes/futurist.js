/** `futurist` — GENERATED from the [data-theme='futurist'] scope in tokens/futurist.css.
 *
 * The neon-on-OLED layer existed ONLY as a CSS scope, so every React component on a futurist page
 * resolved through ThemeProvider's last branch (`palette[mode]`) and painted the BASELINE dark
 * scheme — a lavender dashboard on a layer whose entire point is neon. Two mechanisms, one palette,
 * same class of split already fixed for the 100 catalogue themes.
 *
 * Single-mode by design: the layer is defined on absolute black, so `light` and `dark` are the same
 * object rather than a light variant invented to fill the shape. Asking for light mode here returns
 * the OLED scheme, which is the honest answer — the alternative was silently handing back baseline
 * lavender, which is the bug this file exists to close.
 *
 * Roles absent from the CSS scope are derived, not invented: background mirrors surface, surfaceTint
 * mirrors primary, and the mode-independent `fixed` family takes the container pair.
 */
const scheme = {"primary":"#00e5ff","onPrimary":"#000000","primaryContainer":"#03343b","onPrimaryContainer":"#b6f4ff","primaryFixed":"#03343b","primaryFixedDim":"#00e5ff","onPrimaryFixed":"#b6f4ff","onPrimaryFixedVariant":"#b6f4ff","inversePrimary":"#00646f","secondary":"#bd77fd","onSecondary":"#000000","secondaryContainer":"#420268","onSecondaryContainer":"#efe1ff","tertiary":"#ff569f","onTertiary":"#000000","tertiaryContainer":"#58012e","onTertiaryContainer":"#ffdee8","error":"#fb666e","onError":"#000000","errorContainer":"#5a0414","onErrorContainer":"#ffdfde","background":"#000000","onBackground":"#e4f1f7","surface":"#000000","onSurface":"#e4f1f7","surfaceVariant":"#1a242e","onSurfaceVariant":"#a8bcc9","surfaceBright":"#1c242d","surfaceDim":"#000000","surfaceContainerLowest":"#000000","surfaceContainerLow":"#070a0d","surfaceContainer":"#0b1015","surfaceContainerHigh":"#121a22","surfaceContainerHighest":"#1a242e","surfaceTint":"#00e5ff","inverseSurface":"#e4f1f7","inverseOnSurface":"#000000","outline":"#5f7688","outlineVariant":"#26323c","shadow":"#000000","scrim":"#000000"};
export default {light: scheme, dark: scheme};
