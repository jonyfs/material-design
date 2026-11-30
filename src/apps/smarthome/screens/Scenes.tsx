import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {NeonCard} from '../../../components/futurist/NeonCard';
import {ElasticPress} from '../../../components/futurist/ElasticPress';
import {Grid, ScreenScroll, SectionTitle, useAppState} from '../../_shared';
import {L, type S} from '../data';
import {ShapeIcon} from '../ui';

export function Scenes() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<S>();
  const active = L.SCENES.find((x) => x.id === s.scene);
  const run = (id: string) => {
    const sc = L.SCENES.find((x) => x.id === id)!;
    set({prev: L.sceneSnapshot(s.devices, sc, s.prev) as S['devices'], devices: L.applyScene(s.devices, sc) as S['devices'], scene: id});
  };
  const undo = () => s.prev && set({devices: L.restoreSnapshot(s.devices, s.prev) as S['devices'], prev: null, scene: null});
  return (
    <ScreenScroll maxWidth={800}>
      {active ? <Banner tone="success" title={`${active.name} is on`} actions={[{label: 'Undo', onPress: undo}]}>{`${Object.keys(active.changes).length} devices changed.`}</Banner> : <Banner tone="info">Pick a scene to set several devices at once. You can undo it.</Banner>}
      <SectionTitle>Scenes</SectionTitle>
      <Grid minItem={200}>
        {L.SCENES.map((sc) => (
          <ElasticPress key={sc.id}>
            <NeonCard interactive accent={s.scene === sc.id ? 'primary' : 'secondary'} style={{padding: 16}} onPress={() => run(sc.id)}>
              <View style={{gap: 8}}>
                <ShapeIcon icon={sc.icon} shape={sc.id === 'movie' ? 'burst' : 'clover8'} />
                <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{sc.name}</Text>
                <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{s.scene === sc.id ? 'Active' : `${Object.keys(sc.changes).length} devices`}</Text>
              </View>
            </NeonCard>
          </ElasticPress>
        ))}
      </Grid>
      <Button variant="tonal" size="m" disabled={!s.prev} onPress={undo}>Undo the scene</Button>
    </ScreenScroll>
  );
}
