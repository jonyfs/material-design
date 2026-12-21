import React from 'react';
import {View, Text, ScrollView} from '../../../../rn';
import {countLabel} from '../../../_shared';
import {useTheme} from '../../../../theme/ThemeContext';
import {EmptyState} from '../../../../components/collections/EmptyState';
import {TextField} from '../../../../components/forms/TextField';
import {Block, Tap, Tonal, VisitStatus} from '../../features/ui/ui';
import {dayOf, timeOf} from '../../features/ui/fmt';
import {queries, type Dataset} from '../../features/engine/engine';
import {useSuite} from '../../features/suite/suite';
import model from './frontDeskModel';

type Customer = Dataset['customers'][number];

/** Search and a read-only client card: visit history and no-show count from the engine. Nothing here changes the client. */
export function Clients() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const [query, setQuery] = React.useState('');
  const [picked, setPicked] = React.useState<string | null>(null);
  const forcedEmpty = s.viewState === 'empty';
  const matches: Customer[] = forcedEmpty ? [] : model.searchClients(s.ds.customers, query);
  const card = matches.find((c) => c.id === picked) ?? null;
  const history = card ? queries.customerHistory(s.ds, card.id) : null;

  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 960, alignSelf: 'center'}}>
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Clients</Text>
      <TextField label="Search clients by name" value={query} onChangeText={setQuery} variant="outlined" clearable />
      {query.trim().length === 0 ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Type a name to find a client.</Text> : null}
      {query.trim().length > 0 && matches.length === 0 ? <EmptyState headline="No client matches" body="Check the spelling, or add a walk-in on the Floor." icon="search_off" /> : null}

      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Matching clients" style={{flexGrow: 1, flexBasis: 260, gap: 8}}>
          {matches.map((c) => (
            <Tap key={c.id} role="radio" checked={card?.id === c.id} label={`${c.firstName} ${c.lastName}`} onPress={() => setPicked(c.id)} radius={16}
              style={{minHeight: 56, padding: 12, backgroundColor: card?.id === c.id ? colors.secondaryContainer : colors.surfaceContainerLow}}>
              <Text style={[typescale.titleSmall, {color: card?.id === c.id ? colors.onSecondaryContainer : colors.onSurface}]}>{`${c.firstName} ${c.lastName}`}</Text>
            </Tap>
          ))}
        </View>

        {card && history ? (
          <View style={{flexGrow: 2, flexBasis: 360}}>
            <Block title={`${card.firstName} ${card.lastName}`}>
              <Tonal style={{gap: 8}}>
                <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{`${countLabel(history.doneCount, 'visit')} done, ${countLabel(history.noShowCount, 'no-show')}`}</Text>
                <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{history.lastDoneAt ? `Last visit ${dayOf(history.lastDoneAt, s.tz)}` : 'No finished visit yet'}</Text>
              </Tonal>
              {history.visits.length === 0 ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>No visits on record.</Text> : null}
              {history.visits.map((v) => (
                <Tonal key={v.id} style={{gap: 4}} pad={12}>
                  <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{`${dayOf(v.startMs, s.tz)}, ${timeOf(v.startMs, s.tz)}`}</Text>
                  <VisitStatus status={v.status} />
                </Tonal>
              ))}
            </Block>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
