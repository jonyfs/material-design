import React from 'react';
import {View, StyleSheet, I18nManager, AccessibilityInfo, findNodeHandle, Platform, useWindowDimensions} from '../../rn';
import type {LayoutChangeEvent} from 'react-native';
import {useTheme} from '../../theme/ThemeContext';
import {webProps, webStyle} from '../../webStyle';
import {Icon} from '../core/Icon';
import {Divider} from '../core/Divider';
import {IconButton} from '../buttons/IconButton';
import {listDetailMode, focusTarget, DEFAULT_LIST_DETAIL_BREAKPOINT} from './listDetailMode.js';

/**
 * M3 canonical list-detail layout: a list and the detail of the selected item side by side on a wide
 * window, one at a time on a narrow one.
 *
 * `NavigationSuite` decides how the app is navigated; this decides how one screen splits. The rule is in
 * `listDetailMode` (unit tested): at the `breakpoint` (default 840dp, the expanded window class) and up
 * both panes show with a divider, the list at a fixed `listWidth` (360dp) and the detail filling the rest.
 * Below it only one pane shows. `selected` says whether an item is open: false shows the list, true shows
 * the detail under a back row.
 *
 * Size comes from the layout's own width (`onLayout`), not the window, so it behaves inside a narrower
 * container; `width` overrides it for stories.
 *
 * Focus and order. The list comes first in the DOM, then the detail, so Tab order matches reading order
 * in LTR and RTL. When an item opens, focus moves to the detail pane; when it closes (back), focus
 * returns to the list pane, so a keyboard or screen reader user never lands on an element that just
 * left. The panes are labelled regions (`listLabel`, `detailLabel`) and take focus programmatically
 * only, they are not extra tab stops. Mirroring: the row direction, the divider side and the back arrow
 * all follow the writing direction.
 */
export interface ListDetailLayoutProps {
  /** The list pane content. */
  list: React.ReactNode;
  /** The detail pane content. At expanded width it is also drawn when nothing is selected (pass a placeholder). */
  detail?: React.ReactNode;
  /** Whether an item is open. On a narrow layout this swaps the list for the detail. */
  selected?: boolean;
  /** Called by the back row of the single-pane detail. Show-the-list is the caller's state change. */
  onBack?: () => void;
  /** Width in dp from which both panes show. Default 840. */
  breakpoint?: number;
  /** Width of the list pane when both show. Default 360. */
  listWidth?: number;
  /** Accessible name of the back control. Default "Back". */
  backLabel?: string;
  /** Names the list region. Default "List". */
  listLabel?: string;
  /** Names the detail region. Default "Detail". */
  detailLabel?: string;
  /** Override the measured width, in dp. */
  width?: number;
  style?: object;
}

const styles = StyleSheet.create({
  root: {flex: 1, minHeight: 0},
  row: {flexDirection: 'row'},
  pane: {minWidth: 0, minHeight: 0},
  single: {flex: 1},
  back: {minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4},
});

/** Moves keyboard (web) or accessibility (native) focus to a pane without making it a tab stop. */
function focusPane(node: unknown) {
  if (!node) return;
  if (Platform.OS === 'web') {
    (node as {focus?: (o?: object) => void}).focus?.({preventScroll: true});
    return;
  }
  const tag = findNodeHandle(node as React.Component);
  if (tag) AccessibilityInfo.setAccessibilityFocus(tag);
}

export function ListDetailLayout({
  list, detail, selected = false, onBack, breakpoint = DEFAULT_LIST_DETAIL_BREAKPOINT, listWidth = 360,
  backLabel = 'Back', listLabel = 'List', detailLabel = 'Detail', width, style,
}: ListDetailLayoutProps) {
  const {colors} = useTheme();
  const win = useWindowDimensions();
  const rootRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const listRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const detailRef = React.useRef<React.ComponentRef<typeof View>>(null);
  const [measured, setMeasured] = React.useState<number | undefined>();
  const [rtl, setRtl] = React.useState<boolean>(I18nManager.isRTL);
  const w = width ?? measured ?? win.width;
  const mode = listDetailMode(w, selected, breakpoint);

  const onLayout = (e: LayoutChangeEvent) => {
    setMeasured(Math.round(e.nativeEvent.layout.width));
    const el = rootRef.current as unknown as Element | null;
    if (Platform.OS === 'web' && el && typeof getComputedStyle === 'function') {
      setRtl(getComputedStyle(el).direction === 'rtl');
    }
  };

  const prev = React.useRef(selected);
  React.useEffect(() => {
    const target = focusTarget(prev.current, selected);
    prev.current = selected;
    if (target === 'detail') focusPane(detailRef.current);
    else if (target === 'list') focusPane(listRef.current);
  }, [selected]);

  const showList = mode !== 'detail';
  const showDetail = mode !== 'list';
  const pane = webStyle({outlineStyle: 'none'});

  return (
    <View
      ref={rootRef}
      onLayout={onLayout}
      style={[styles.root, mode === 'both' ? styles.row : null, {backgroundColor: colors.surface}, style]}>
      {/* The list stays mounted when hidden (display none) so its scroll position and state survive a round
          trip to the detail; display none also removes it from the tab order and the accessibility tree. */}
      <View
          ref={listRef}
          accessibilityLabel={listLabel}
          {...webProps({role: 'region', tabIndex: -1})}
          style={[styles.pane, mode === 'both' ? {width: listWidth} : styles.single, pane, showList ? null : {display: 'none'}]}>
          {list}
        </View>
      {mode === 'both' ? <Divider vertical /> : null}
      {showDetail ? (
        <View
          ref={detailRef}
          accessibilityLabel={detailLabel}
          {...webProps({role: 'region', tabIndex: -1})}
          style={[styles.pane, styles.single, pane]}>
          {mode === 'detail' ? (
            <View style={styles.back}>
              <IconButton
                variant="standard"
                size={48}
                accessibilityLabel={backLabel}
                {...(onBack ? {onPress: onBack} : {})}
                icon={<Icon name="arrow_back" {...(rtl ? {style: webStyle({transform: [{scaleX: -1}]})} : {})} />}
              />
            </View>
          ) : null}
          <View style={styles.single}>{detail}</View>
        </View>
      ) : null}
    </View>
  );
}
