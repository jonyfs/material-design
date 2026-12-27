import React from 'react';
import {View, Text, ScrollView} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {useScrollableBody} from '../../../../../components/useScrollableBody';
import {useSuite} from '../../../features/suite/suite';
import {dayOf} from '../../../features/ui/fmt';
import {Block, Tonal} from '../../../features/ui/ui';
import ownerModel from '../ownerModel';

/** Reviews, pushed from Pulse. Ratings are words and numbers, never colour alone. */
export function Reviews() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const sum = React.useMemo(() => ownerModel.reviewSummary(s.ds), [s.ds]);
  const rows = React.useMemo(() => (s.viewState === 'empty' ? [] : ownerModel.reviews(s.ds)), [s.ds, s.viewState]);
  const scroll = useScrollableBody('Reviews');
  if (rows.length === 0) {
    return (
      <ScrollView {...scroll} contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
        <Tonal style={{gap: 8}}>
          <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>No reviews yet</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Reviews appear after a client rates a visit.</Text>
        </Tonal>
      </ScrollView>
    );
  }
  return (
    <ScrollView {...scroll} contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 1120, alignSelf: 'center'}}>
      <Text accessibilityRole="header" style={[typescale.displaySmall, {color: colors.onSurface}]}>Reviews</Text>
      <Text accessibilityLabel={`Average ${sum.average} out of 5 from ${sum.total} reviews`} style={[typescale.headlineSmall, {color: colors.onSurface}]}>{`${sum.average} out of 5 from ${sum.total} reviews`}</Text>
      <Block title="Distribution">
        {sum.counts.map((c, i) => (
          <Text key={i} style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${i + 1} star${i ? 's' : ''}: ${c}`}</Text>
        ))}
      </Block>
      <Block title="Latest">
        {rows.map((r) => (
          <Tonal key={r.id} level="surfaceContainer" style={{gap: 4}}>
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{`${r.publicName}, ${r.rating} of 5 stars`}</Text>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${dayOf(r.createdAt, s.tz)}`}</Text>
            <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{r.comment}</Text>
            {r.privateNote ? <View><Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`Private note: ${r.privateNote}`}</Text></View> : null}
          </Tonal>
        ))}
      </Block>
    </ScrollView>
  );
}
