/**
 * What opens a tooltip, as plain state so it can be unit tested. A tooltip is open while any of these hold:
 * the pointer is over the trigger (`hover`), the trigger has keyboard focus (`focus`), or the trigger was
 * long-pressed (`press`, the touch route). Escape closes it whatever held it open, as WCAG 1.4.13 asks
 * (dismissable without moving the pointer or focus). The next hover, focus or long press opens it again.
 */
export const CLOSED = Object.freeze({hover: false, focus: false, press: false});

/** @param {{hover: boolean, focus: boolean, press: boolean}} state */
export function tooltipReduce(state, event) {
  switch (event) {
    case 'hoverIn': return {...state, hover: true};
    case 'hoverOut': return {...state, hover: false};
    case 'focus': return {...state, focus: true};
    case 'blur': return {...state, focus: false};
    case 'longPress': return {...state, press: true};
    case 'pressOut': return {...state, press: false};
    case 'escape': return CLOSED;
    default: return state;
  }
}

export const isOpen = (state) => state.hover || state.focus || state.press;
