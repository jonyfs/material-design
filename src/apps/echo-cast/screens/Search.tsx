import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Icon} from '../../../components/core/Icon';
import {SearchBar} from '../../../components/expressive/SearchBar';
import {ToggleButton} from '../../../components/expressive/ToggleButton';
import {LoadingIndicator} from '../../../components/expressive/LoadingIndicator';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, useAppState} from '../../_shared';
import {TOPICS, episodes, filterEpisodes, toggleIn} from '../data';
import {Toast, type EcState} from '../ui';
import {EpisodeRows} from './Rows';

export function Search() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<EcState>();
  // A short simulated lookup, so the loading state is visible after every change.
  React.useEffect(() => {
    if (!s.query && !s.topics.length) return;
    set({searching: true});
    const id = setTimeout(() => set({searching: false}), 400);
    return () => clearTimeout(id);
  }, [s.query, s.topics, set]);
  const results = filterEpisodes(episodes, {query: s.query, topics: s.topics});
  const active = !!s.query || s.topics.length > 0;
  return (
    <ScreenScroll maxWidth={760}>
      <SearchBar value={s.query} placeholder="Search shows and episodes" accessibilityLabel="Search shows and episodes" leading={<Icon name="search" />} onChangeText={(t) => set({query: t})} />
      <SectionTitle>Topics</SectionTitle>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {TOPICS.map((t) => <ToggleButton key={t} variant="tonal" size="m" selected={s.topics.includes(t)} onChange={() => set({topics: toggleIn(s.topics, t)})}>{t}</ToggleButton>)}
      </View>
      <SectionTitle>{active ? `${results.length} ${results.length === 1 ? 'result' : 'results'}` : 'Browse all episodes'}</SectionTitle>
      {s.searching ? (
        <View accessibilityRole="progressbar" accessibilityLabel="Searching" style={{alignItems: 'center', padding: 24}}>
          <LoadingIndicator size={48} contained />
          <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant, marginTop: 8}]}>Searching</Text>
        </View>
      ) : results.length ? (
        <EpisodeRows items={results.slice(0, 12)} />
      ) : (
        <EmptyState variant="noResults" headline="No episodes found" body="Check the spelling or clear a topic." action={{label: 'Clear search', onPress: () => set({query: '', topics: []})}} />
      )}
      <Toast />
    </ScreenScroll>
  );
}
