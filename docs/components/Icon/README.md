# Icon

```tsx
<Icon name="home" />
<Icon name="favorite" size={20} color={colors.primary} />
<Icon codepoint="e88a" />
```

**Pass `codepoint` for anything that must render on iOS.** Material Symbols maps the string "home"
to a glyph through an OpenType ligature, and React Native does not reliably resolve ligatures on
iOS — the name form works under react-native-web and on Android, then silently renders as literal
text on device. This is the single most common way icons break in an RN port.

**Icons are hidden from assistive tech by default, and that is deliberate.** An icon's glyph IS text —
that is how an icon font works — so an unhidden one contributes its ligature name to the parent's
accessible name, and engines disagree about whether to drop it: the same list row announces "folder
Design 12 files" in one browser and "Design 12 files" in another. It also leaks into copy-all and into
any `textContent` snapshot, because `userSelect: 'none'` suppresses the affordance, not the content.

An icon beside a label carries nothing the label does not, which covers almost every use. When the
icon genuinely is the only information, pass `accessibilityLabel` and it becomes a labelled image with
the label — not the ligature — announced.

```jsx
<Icon name="folder" />                              {/* decorative, hidden */}
<Icon name="error" accessibilityLabel="Error" />    {/* meaningful, announced */}
```

**Leave `size` and `color` off unless you mean them.** On the web the icon carries `md-icon` and
writes no inline size or colour, so the cascade tints it contextually — `.md-chip > .md-icon` is 18px
and primary, and a chip in a dark theme recolours by itself. An unconditional inline value would beat
every one of those rules and freeze the icon at the baseline light scheme. On native there is no
cascade, so the component writes both inline from the theme. Same component, each runtime getting the
mechanism it actually has.

**The variable axes are gone.** FILL, wght, GRAD and opsz are what the web version animates; RN
exposes no `font-variation-settings` equivalent, so there is no way to reach them. Ship the static
outlined face, and link a second font file if you need filled as well.

The font must be linked into the app bundle under the PostScript name
`MaterialSymbolsOutlined`. RN resolves fonts by that name only — there is no fallback chain.

**A missing font fails quietly, so the component makes it loud.** RN falls back to the platform font
and renders the literal ligature word, which at icon size inside a fixed-width control reads as noise
or gets cut off — indistinguishable from "the icon was never passed". On the web the component asks
`document.fonts` whether the face can be fetched and draws a dashed placeholder plus one console
warning instead. On device there is no equivalent API — RN cannot report whether a linked font
resolved — so `codepoint` is the real defence there.

The check has two stages and both are load-bearing.

`document.fonts.load()` comes first because a linked-but-unused webfont is not loaded — `check()`
alone returns false until something renders text in the face. Drawing a placeholder on that false
answer would mean the face is never requested, the check never turns true, and the icon stays a
dashed box permanently.

Then it waits for `document.fonts.ready` before it is willing to answer "unavailable". `load()`
resolving does not mean the document's font set has settled, so `check()` can still say false at that
moment — and latching there is worse than the failure being guarded against: every Icon in every
consuming app would draw a dashed box and log a warning about a font that is perfectly fine. A false
answer before `ready` means "not yet", not "missing".
