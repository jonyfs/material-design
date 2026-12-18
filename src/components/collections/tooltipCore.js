/**
 * What opens a tooltip, as plain state so it can be unit tested. A tooltip is open while any of these hold:
 * the pointer is over the trigger (`hover`), the trigger has keyboard focus (`focus`), or the trigger was
 * long-pressed (`press`, the touch route), or the pointer is over the tooltip itself (`content`).
 * Hover on the content is tracked apart from hover on the trigger so the pointer can travel from one
 * to the other without the tooltip closing in between (hoverable, WCAG 1.4.13). A long press stays
 * open after the finger lifts, so the text can be read; it ends on the next press, a tap elsewhere
 * (`outside`), blur or Escape. Escape closes it whatever held it open (dismissable without moving the
 * pointer or focus). The next hover, focus or long press opens it again. Keyboard focus inside a rich
 * tooltip (`within`, its actions) also holds it open, so Tab can move from the trigger to an action.
 */
export const CLOSED = Object.freeze({hover: false, focus: false, press: false, content: false, within: false});

/** @param {{hover: boolean, focus: boolean, press: boolean, content: boolean, within: boolean}} state */
export function tooltipReduce(state, event) {
  switch (event) {
    case 'hoverIn': return {...state, hover: true};
    case 'hoverOut': return {...state, hover: false};
    case 'focus': return {...state, focus: true};
    case 'blur': return {...state, focus: false, press: false};
    /* Keyboard focus inside a rich tooltip (its actions). `focusToContent` is the trigger's blur when focus
       moves into the tooltip: one event, so the tooltip never closes (and unmounts its actions) in between. */
    case 'focusToContent': return {...state, focus: false, press: false, within: true};
    case 'contentFocus': return {...state, within: true};
    case 'contentBlur': return {...state, within: false};
    case 'contentIn': return {...state, content: true};
    case 'contentOut': return {...state, content: false};
    case 'longPress': return {...state, press: true};
    case 'pressIn':
    case 'outside': return {...state, press: false};
    case 'escape': return CLOSED;
    default: return state;
  }
}

export const isOpen = (state) => state.hover || state.focus || state.press || state.content || !!state.within;
