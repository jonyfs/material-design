/**
 * Calls `cut` once when a held value is stopped, which `Animated` also does when the last view that uses the value
 * unmounts. A real animation then ends with `finished: false`; a held one has to be told. Returns the undo.
 */
export function onCutShort(value: any, cut: () => void) {
  const undo = () => { delete value.stopAnimation; };
  value.stopAnimation = (callback?: (v: number) => void) => {
    undo();
    cut();
    value.stopAnimation(callback);
  };
  return undo;
}
