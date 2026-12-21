import {webProps} from '../../webStyle';

/**
 * Props for a list that is closed but still drawn while it leaves (Select, Autocomplete): it takes no press and
 * assistive technology does not find it. react-native-web drops the two native hiding props, so the web gets `aria-hidden`.
 */
export function leavingProps(leaving: boolean): object {
  if (!leaving) return {};
  return {
    pointerEvents: 'none',
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
    ...webProps({'aria-hidden': true}),
  };
}
