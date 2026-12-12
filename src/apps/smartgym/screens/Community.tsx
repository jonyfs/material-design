import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {Chip} from '../../../components/collections/Chip';
import {ScreenScroll, SectionTitle, useAppState} from '../../_shared';
import {feed} from '../data';
import type {GymState} from '../state';

export function Community() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<GymState>();
  const toggle = (id: string) => set({liked: s.liked.includes(id) ? s.liked.filter((x) => x !== id) : [...s.liked, id]});
  return (
    <ScreenScroll maxWidth={760}>
      <SectionTitle>Feed from friends and coaches</SectionTitle>
      {feed.map((p) => {
        const liked = s.liked.includes(p.id);
        return (
          <Card key={p.id} variant="outlined" style={{padding: 16, gap: 8}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <Text style={[typescale.titleSmall, {color: colors.onSurface, flex: 1}]}>{p.who}</Text>
              <Chip variant="suggestion" label={p.role} />
            </View>
            <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{p.text}</Text>
            <Button variant={liked ? 'tonal' : 'text'} size="s" icon={<Icon name={liked ? 'favorite' : 'favorite_border'} />} onPress={() => toggle(p.id)}
              accessibilityLabel={`${liked ? 'Unlike' : 'Like'} the post by ${p.who}`}>
              {`${p.likes + (liked ? 1 : 0)} likes`}
            </Button>
          </Card>
        );
      })}
    </ScreenScroll>
  );
}
