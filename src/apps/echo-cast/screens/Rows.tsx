import React from 'react';
import {Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {SegmentedList} from '../../../components/expressive/SegmentedList';
import {useAppNav, fixtures as f} from '../../_shared';
import {formatTime, type Episode} from '../data';
import {Deco} from '../ui';

/** Episode rows; selecting one opens the episode detail. */
export function EpisodeRows({items}: {items: Episode[]}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  return (
    <SegmentedList
      onSelect={(i) => nav.push({screen: 'episode', params: {id: items[i].id}, title: items[i].title})}
      items={items.map((e) => ({
        headline: e.title,
        supporting: `${e.show} · ${f.relativeDay(f.daysFromAnchor(e.day))}`,
        leading: <Deco><Avatar name={e.show} size="m" shape="rounded" /></Deco>,
        trailing: <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{formatTime(e.seconds)}</Text>,
      }))}
    />
  );
}
