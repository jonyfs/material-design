/* Misuse checks for AppShell, so a bad setup fails with a clear message instead of rendering a broken app. */

/** @returns {string[]} one message per problem; empty when the sections are usable. */
function validateShell(sections) {
  if (!Array.isArray(sections) || sections.length === 0) {
    return ['AppShell needs at least 2 sections (got none).'];
  }
  const errors = [];
  if (sections.length < 2) errors.push('AppShell needs 2 to 5 sections; one destination is not a navigation.');
  if (sections.length > 5) errors.push(`AppShell shows at most 5 sections (got ${sections.length}); move the rest into a section.`);
  const seen = new Set();
  sections.forEach((s, i) => {
    if (!s || typeof s.id !== 'string' || s.id === '') { errors.push(`section ${i} needs a non-empty id.`); return; }
    if (seen.has(s.id)) errors.push(`duplicate section id "${s.id}".`);
    seen.add(s.id);
    if (!s.screen) errors.push(`section "${s.id}" has no screen component.`);
  });
  return errors;
}

/** Throws when a route names a screen that `screens` does not register. */
function assertRegistered(route, screens) {
  if (!route || typeof route.screen !== 'string') throw new Error('AppNav.push: a route needs a screen name.');
  if (!screens || !screens[route.screen]) {
    const known = Object.keys(screens || {});
    throw new Error(`AppNav.push: no screen registered for route "${route.screen}". Registered: ${known.length ? known.join(', ') : '(none)'}. Pass it in AppShell's \`screens\`.`);
  }
}

export {validateShell, assertRegistered};
export default {validateShell, assertRegistered};
