/* react-native-web adds `hovered` and `focused` to Pressable's render state; RN's own type declares
   only `pressed`. Hosts of a StateLayer type their render callback with this. */
export type PressState = {pressed: boolean; hovered?: boolean; focused?: boolean};
