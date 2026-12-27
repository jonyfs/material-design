/* Counts with their noun. The copy is English only, and Hermes does not document Intl.PluralRules, so the rule is n === 1. */

/** "1 visit", "3 visits"; pass `plural` for an irregular noun ("person", "people") or a phrase whose verb changes too. */
function countLabel(n, singular, plural = `${singular}s`) { return `${n} ${n === 1 ? singular : plural}`; }

export {countLabel};
export default {countLabel};
