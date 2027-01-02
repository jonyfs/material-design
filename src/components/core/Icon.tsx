import React from 'react';
import {Text, View, StyleSheet, Platform} from '../../rn';
import {useTheme, ThemeContext} from '../../theme/ThemeContext';

/**
 * Material Symbols glyph.
 *
 * Two things about icons in React Native that have no web equivalent, and both bite silently:
 *
 * 1. **Ligatures.** Material Symbols turns the string "home" into a glyph through an OpenType
 *    ligature. React Native does not reliably resolve ligatures on iOS — it works under
 *    react-native-web and on Android, then renders the literal word on device. So `name` is the
 *    convenient form and `codepoint` is the guaranteed one.
 *
 *        <Icon name="home" />
 *        <Icon codepoint="e88a" />   // the same glyph, guaranteed on every platform
 *
 * 2. **Font resolution.** RN matches fonts by POSTSCRIPT name and the browser by CSS FAMILY name,
 *    and the two differ for this face. Worse, a miss is not an error: RN falls back to the platform
 *    font and renders the ligature text, so a wrong font name produces controls full of small words
 *    instead of icons, with no error anywhere. This component therefore CHECKS that the face is
 *    available and draws a conspicuous placeholder when it is not, rather than passing the problem on.
 *
 * The variable axes (FILL, wght, GRAD, opsz) that the web version animates are NOT reachable from
 * React Native — it exposes no font-variation-settings equivalent. Ship the static outlined face and
 * link a second file if you need filled too.
 */
export interface IconProps {
  /** Material Symbols name, e.g. 'home'. Resolved as a ligature — see the iOS caveat. */
  name?: string;
  /** Hex codepoint without the '\u', e.g. 'e88a'. Overrides `name` and always renders. */
  codepoint?: string;
  /** Omit on the web and the cascade sizes the icon contextually; required on native. */
  size?: number;
  /** Omit on the web and the cascade tints the icon contextually; required on native. */
  color?: string | undefined;
  /** The filled optical variant. Web only — RN cannot reach the FILL axis. */
  filled?: boolean;
  /**
   * Only pass this when the icon carries meaning no adjacent text already carries. Supplying it makes
   * the icon a labelled image; omitting it hides the icon from assistive tech entirely, which is the
   * right default — see the note on the component.
   */
  accessibilityLabel?: string;
  /** Web alias for `accessibilityLabel`. */
  'aria-label'?: string;
  style?: object;
  children?: string;
}

const WEB_FAMILY = 'Material Symbols Outlined';
const NATIVE_FAMILY = 'MaterialSymbolsOutlined';

const styles = StyleSheet.create({
  glyph: {
    fontFamily: Platform.OS === 'web' ? WEB_FAMILY : NATIVE_FAMILY,
    fontWeight: '400',
    fontStyle: 'normal',
    /* An inherited letter-spacing breaks ligature matching, and the icon then renders as the literal
       word. RN does not inherit across a View boundary but the DOM does, so this has to be pinned. */
    letterSpacing: 0,
    /* The same for an inherited `text-transform`: an upper-cased name matches no ligature (#535). */
    textTransform: 'none',
    textAlign: 'center',
    includeFontPadding: false,
  },
  missing: {borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center'},
});
let warned = false;

const loads = new Map<string, Promise<unknown>>();

/**
 * The load for one face spec, requested once and shared by every icon, and the settled font set. `fonts.ready`
 * is read on every call, never cached, so the authoritative answer always waits for the CURRENT font set. A
 * load that rejects is forgotten, so the next icon asks again.
 */
function fontWaits(fonts: {load: (spec: string) => unknown; ready: Promise<unknown>}, spec: string) {
  let loaded = loads.get(spec);
  if (!loaded) {
    loaded = Promise.resolve(fonts.load(spec));
    loaded.catch(() => loads.delete(spec));
    loads.set(spec, loaded);
  }
  return {loaded, settled: Promise.all([loaded, fonts.ready])};
}

/**
 * Is the icon face actually available?
 *
 * Only answerable on the web, where `document.fonts` exists.
 *
 * Two calls, not one, and the ordering of both matters.
 *
 * `load()` is required because a linked-but-unused webfont is NOT loaded: `check()` returns false
 * until something renders text in the face. If a false check made this component draw a placeholder
 * instead of text, the face would never be requested, the check would never turn true, and the icon
 * would stay a dashed box forever.
 *
 * Waiting for `fonts.ready` is required because `load()` resolving does not mean the document's font
 * set has settled — `check()` can still answer false at that moment. Latching `false` there is worse
 * than the failure this was written to catch: every Icon in every consuming app would draw a dashed
 * box and log a warning telling the developer to re-bundle a font that is fine. So `ok` is only ever
 * set false AFTER `fonts.ready` resolves; before that a false answer is treated as "not yet".
 *
 * On device none of this applies — RN cannot report whether a linked font resolved, so this returns
 * true there and `codepoint` is the real defence.
 */
function useFontAvailable(size: number) {
  const canCheck =
    Platform.OS === 'web' && typeof document !== 'undefined' && !!(document as any).fonts;
  const [ok, setOk] = React.useState(true);

  React.useEffect(() => {
    if (!canCheck) return undefined;
    const fonts = (document as any).fonts;
    const spec = `${size}px '${WEB_FAMILY}'`;
    let cancelled = false;

    /** `final` distinguishes "not yet" from "not available" — only the latter may latch. */
    const settle = (final: boolean) => {
      if (cancelled) return;
      const available = fonts.check(spec);
      if (available) {
        setOk(true);
        return;
      }
      if (!final) return;
      /* Not available after the font set settled: forget the shared load, so an icon mounted later requests it again. */
      loads.delete(spec);
      setOk(false);
      if (!warned) {
        warned = true;
        console.warn(
          `[Icon] The '${WEB_FAMILY}' face could not be loaded, so glyphs cannot render. On the web, ` +
          `link it from Google Fonts (tokens/typography.css already does). In an app, bundle the font ` +
          `under the PostScript name '${NATIVE_FAMILY}' — RN matches on that name only and fails ` +
          `silently otherwise.`
        );
      }
    };

    /* One load, two settles. `load()` requests the face; the first settle takes the early answer if
       it is already positive, the second is the authoritative one once the document's font set has
       finished. The load is shared by every icon of this size (see `fontWaits`), so a list of a hundred
       icons makes one request, not a hundred. Each icon still asks `check()` itself when they settle. */
    const {loaded, settled} = fontWaits(fonts, spec);
    loaded.then(() => settle(false), () => settle(false));
    settled.then(() => settle(true), () => settle(true));

    return () => {
      cancelled = true;
    };
  }, [canCheck, size]);

  return !canCheck || ok;
}

export function Icon({name, codepoint, size, color, filled, accessibilityLabel, style, children, ...rest}: IconProps) {
  const {colors} = useTheme();
  const web = Platform.OS === 'web';
  /* Which tinting mechanism is in play depends on whether a ThemeProvider is mounted, and getting
     that wrong makes icons invisible rather than merely off-colour. See the note by `sizing`. */
  const themed = React.useContext(ThemeContext) != null;
  const px = size ?? 24;
  const available = useFontAvailable(px);
  const tint = color || colors.onSurfaceVariant;
  const label = accessibilityLabel || rest['aria-label'];

  /* An icon's glyph is TEXT — that is how an icon font works, and it is the one consequence of the
     ligature approach that no amount of styling hides. `userSelect: 'none'` suppresses the affordance,
     not the content: a programmatic range over the row still yields "folder", so copy-all,
     textContent snapshots and every extraction path read the icon's name as a word. Worse, an
     unhidden glyph inside a `role="button"` contributes that word to the parent's accessible name,
     and engines disagree about whether to drop it — so the same row announces "folder Design 12 files"
     in some browsers and "Design 12 files" in others.

     So the default is HIDDEN, with no role at all: an icon beside a label carries nothing the label
     does not, which is the overwhelming majority of uses. Passing `accessibilityLabel` opts into the
     labelled-image case explicitly, and then the label — not the ligature — is what gets announced.
     Hiding also covers the `codepoint` path, where the text node is a Private Use Area character that
     would otherwise leak as a replacement glyph rather than a word. */
  /* `as const` keeps the two role strings as the literals RN's prop types accept, instead of `string`. */
  const a11y = label
    ? {accessibilityRole: 'image', accessibilityLabel: label} as const
    : {'aria-hidden': true, importantForAccessibility: 'no-hide-descendants'} as const;

  /* Conspicuous rather than absent. A failed glyph renders as the literal ligature word, which at
     icon size inside a fixed-width control reads as noise or gets cut off — indistinguishable from
     "the icon was never passed". A dashed box is unmistakably a missing asset. */
  if (!available) {
    return (
      <View
        {...a11y}
        style={[styles.missing, {width: px, height: px, borderRadius: 3, borderColor: tint}, style]}
      />
    );
  }

  const glyph = codepoint ? String.fromCodePoint(parseInt(codepoint, 16)) : children || name || '';

  /* On the web the icon also carries `md-icon`, so the cascade can size and tint it contextually —
     `.md-chip > .md-icon` is 18px and primary, and a chip in a dark theme recolours by itself. React
     Native has no cascade, so there the values must be written inline or nothing sets them at all. */
  const webOnly = web ? {className: ['md-icon', filled ? 'md-icon--filled' : ''].filter(Boolean).join(' ')} : null;
  /* On web, `display` and `verticalAlign` must be stated even though `.md-icon` declares them. The
     seam's Text writes `display: inline` for RN's inline text semantics, and an inline style beats a
     class — so `.md-icon`'s `inline-flex` never applied, its `width/height: 1em` was ignored (an inline
     box has no box), and `vertical-align: baseline` sat the glyph on the text baseline instead of
     centring it in the row. It only looked right inside `.md-chip`, because a flex parent blockifies
     its children and handed the box back by accident. Size and colour stay OUT of here — those are
     exactly what the cascade must govern contextually. */
  const webBox = web
    ? {display: 'inline-flex', alignItems: 'center', justifyContent: 'center', verticalAlign: 'middle'}
    : null;
  /* Colour follows whichever mechanism is actually theming the tree, and "web" alone does not answer
     that. Themes reach the cascade through a `data-theme` scope, but a ThemeProvider themes through
     React context and sets no such attribute — so under a provider the cascade is still serving the
     BASELINE LIGHT palette while every sibling has switched to dark. Omitting the inline colour there
     left icons at `#1d1b20` on a dark surface: 1.04:1, invisible. So the test is `themed`, not `web`.

     · provider mounted  → write the colour inline, exactly as native does
     · no provider (web) → omit it, and let the cascade tint contextually as before

     Size is different and stays gated on `web`: the cascade sizes icons by context and no provider
     carries a per-slot icon size, so there is nothing better to write inline. */
  const inlineColor = color !== undefined ? color : themed ? tint : undefined;
  const sizing = web
    ? {...(size !== undefined ? {fontSize: px, lineHeight: px, width: px, height: px} : null), ...(inlineColor !== undefined ? {color: inlineColor} : null)}
    : {fontSize: px, lineHeight: px, width: px, height: px, color: tint};

  return (
    /* `allowFontScaling={false}`: the glyph is sized in dp inside a fixed box, like any image. Scaled with the system
       text size it outgrows that box on device and is clipped or overlaps its neighbours. */
    <Text {...a11y} {...webOnly} allowFontScaling={false} style={[styles.glyph, webBox, sizing, style]}>
      {glyph}
    </Text>
  );
}
