/* Pure sizing helpers for ScreenFrame and the gallery grid, kept free of React so node:test can cover them. */

/** Device presets in dp. */
const DEVICES = {
  compact: {width: 390, height: 844},
  large: {width: 430, height: 932},
  tabletPortrait: {width: 768, height: 1024},
  tabletLandscape: {width: 1280, height: 800},
};

const MIN_SCALE = 0.1;

/** Phones (< 600dp wide) and short landscape windows (< 480dp tall) render full-bleed; anything else shows a device frame. */
function frameMode(width, height) {
  return width < 600 || height < 480 ? 'bleed' : 'framed';
}

/** Scale that fits a w x h frame into the available box. Never above 1. */
function fitScale(availW, availH, w, h) {
  return Math.max(MIN_SCALE, Math.min(1, availW / w, availH / h));
}

/** Material 3 window size classes. */
function layoutClass(width) {
  return width < 600 ? 'compact' : width < 840 ? 'medium' : 'expanded';
}

/** Gallery grid columns for a container width. */
function gridColumns(width) {
  return width < 560 ? 1 : width < 900 ? 2 : width < 1360 ? 3 : 4;
}

function resolveDevice(name) {
  return DEVICES[name] || DEVICES.compact;
}

export {DEVICES, frameMode, fitScale, layoutClass, gridColumns, resolveDevice};
