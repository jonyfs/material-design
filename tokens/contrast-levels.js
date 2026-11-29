/**
 * Contrast-ratio helper for the specimen cards.
 *
 * `_hct.js` exposes `ratioOfTones`, which takes TONES; a card has hexes. Rather than re-deriving the
 * conversion inline in card markup (where it would be copied per card and drift), it lives here as one
 * function over the same engine.
 *
 * Classic script, not a module: the cards load it with a plain `<script src>` alongside `_hct.js`, and a
 * file with an `export` is a syntax error in that position. Named `MDContrast` to stay clear of the
 * top-level identifiers `_hct.js` already declares in the shared global scope.
 *
 * The engine is resolved inside `ratio()`, not at parse time. The first version checked for `MDHct` on
 * load and logged an error when it was missing, which fired on pages that never call this file at all —
 * anything that evaluates the project's scripts picked up the complaint. A helper that is not used should
 * be silent; the failure belongs at the call, where it can name what was actually attempted.
 */
(function () {
  const engine = () => {
    const H = globalThis.MDHct;
    if (!H) throw new Error('MDContrast.ratio: tokens/_hct.js must be loaded first.');
    return H;
  };
  const ratio = (a, b) => {
    const H = engine();
    return H.ratioOfTones(H.rgb2lab(a)[0], H.rgb2lab(b)[0]);
  };
  globalThis.MDContrast = {ratio};
})();
