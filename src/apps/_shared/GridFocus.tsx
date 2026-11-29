import React from 'react';
import {View, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Button} from '../../components/buttons/Button';
import {AppShell, ScreenScroll, useAppNav, type AppSection} from './AppShell';
import {Grid, SectionTitle} from './ui';

/* Regression fixture: a section whose Grid items open a detail. Opening a detail hides the section
   (display: none), which makes onLayout report width 0. The Grid must keep its items mounted, so
   focus can return to the opener and item state survives. Mounts are counted on window.__gridFocus. */

declare global { interface Window { __gridFocus?: {mounts: number; unmounts: number}; } }
const counters = () => {
  if (typeof window === 'undefined') return {mounts: 0, unmounts: 0};
  return (window.__gridFocus ??= {mounts: 0, unmounts: 0});
};

function Item({n}: {n: number}) {
  const nav = useAppNav();
  const {colors, typescale} = useTheme();
  React.useEffect(() => { counters().mounts += 1; return () => { counters().unmounts += 1; }; }, []);
  return (
    <View style={{gap: 8, padding: 12, borderRadius: 12, backgroundColor: colors.surfaceContainer}}>
      <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`Item ${n}`}</Text>
      <Button variant="tonal" onPress={() => nav.push({screen: 'detail', params: {n}, title: `Item ${n}`})}>{`Open item ${n}`}</Button>
    </View>
  );
}

function Items() {
  return (
    <ScreenScroll>
      <SectionTitle>Items</SectionTitle>
      <Grid minItem={240}>{[1, 2, 3, 4].map((n) => <Item key={n} n={n} />)}</Grid>
    </ScreenScroll>
  );
}

function Other() {
  const {colors, typescale} = useTheme();
  return <ScreenScroll><Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>Another section.</Text></ScreenScroll>;
}

function Detail() {
  const {colors, typescale} = useTheme();
  return <ScreenScroll><Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>Detail. Press Escape or Back.</Text></ScreenScroll>;
}

const sections: AppSection[] = [
  {id: 'items', label: 'Items', icon: 'grid_view', screen: Items},
  {id: 'other', label: 'Other', icon: 'info', screen: Other},
];

export function GridFocusApp({width}: {width?: number}) {
  // Reset the counters on every fixture mount. Layout effects run before the items' passive mount effects.
  React.useLayoutEffect(() => { const c = counters(); c.mounts = 0; c.unmounts = 0; }, []);
  return <AppShell name="Grid focus" sections={sections} screens={{detail: Detail}} width={width} />;
}
