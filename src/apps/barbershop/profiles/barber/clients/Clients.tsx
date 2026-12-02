import React from 'react';
import {View, Text, ScrollView, FlatList} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {EmptyState} from '../../../../../components/collections/EmptyState';
import {Button} from '../../../../../components/buttons/Button';
import {TextField} from '../../../../../components/forms/TextField';
import {useSuite} from '../../../features/suite/suite';
import {Block, Tap, Tonal, VisitStatus} from '../../../features/ui/ui';
import {queries, type Dataset} from '../../../features/engine/engine';
import clientsModel from './clientsModel';
import {dayOf, timeOf} from '../../../features/ui/fmt';

const textOf = (v: unknown, fallback: string) => (typeof v === 'string' && v.length > 0 ? v : fallback);

/** This barber's clients with search, a virtualised list, and one client's visit history and notes (read only). */
export function Clients({membershipId, tz}: {membershipId: string; tz: string}) {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const [query, setQuery] = React.useState('');
  const [openId, setOpenId] = React.useState<string | null>(null);
  const forcedEmpty = s.viewState === 'empty';
  const all = React.useMemo(() => (forcedEmpty ? [] : clientsModel.clientRows(s.ds.appointments, membershipId, (id) => nameOf(s.ds, id))), [s.ds, membershipId, forcedEmpty]);
  const shown = React.useMemo(() => clientsModel.filterRows(all, query), [all, query]);
  const open = openId ? all.find((c) => c.id === openId) ?? null : null;

  if (open) {
    return <ClientDetail id={open.id} name={open.name} membershipId={membershipId} ds={s.ds} tz={tz} onBack={() => setOpenId(null)} />;
  }
  if (all.length === 0) {
    return <EmptyState headline="No clients yet" body="Clients appear here after their first visit with you." icon="group" />;
  }
  return (
    <View style={{flex: 1, padding: 16, gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Clients</Text>
      <TextField label="Search clients" value={query} onChangeText={setQuery} variant="outlined" clearable />
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]} accessibilityLiveRegion="polite">{`${shown.length} of ${all.length} clients`}</Text>
      {shown.length === 0 ? (
        <EmptyState headline="No client matches" body="Check the spelling, or clear the search to see all your clients." icon="search_off" />
      ) : (
        <FlatList
          style={{flex: 1}}
          data={shown}
          keyExtractor={(c) => c.id}
          initialNumToRender={12}
          windowSize={7}
          renderItem={({item}) => {
            const line = `${item.name}, ${visitsWord(item.visits)}, last ${dayOf(item.lastMs, tz)}`;
            return (
              <Tap label={line} onPress={() => setOpenId(item.id)} radius={16}
                style={{minHeight: 56, padding: 12, marginBottom: 8, backgroundColor: colors.surfaceContainerLow, justifyContent: 'center'}}>
                <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{line}</Text>
              </Tap>
            );
          }}
        />
      )}
    </View>
  );
}

/** "1 visit" or "3 visits". */
const visitsWord = (n: number) => `${n} ${n === 1 ? 'visit' : 'visits'}`;

function nameOf(ds: Dataset, id: string): string {
  const c = queries.table(ds, 'customers').get(id);
  if (!c) return 'Client';
  const full = `${textOf(c.firstName, '')} ${textOf(c.lastName, '')}`.trim();
  return full || 'Client';
}

/** One client: counts of this barber visits, the visit list, and the notes this barber may read. Read only. */
function ClientDetail({id, name, membershipId, ds, tz, onBack}: {id: string; name: string; membershipId: string; ds: Dataset; tz: string; onBack: () => void}) {
  const {colors, typescale} = useTheme();
  const history = React.useMemo(() => clientsModel.historyOf(queries.customerHistory(ds, id).visits, membershipId), [ds, id, membershipId]);
  const notes = React.useMemo(() => clientsModel.visibleNotes(ds.customerNotes, id, membershipId), [ds, id, membershipId]);
  const summary = `${history.done} done, ${history.noShow} missed, ${history.cancelled} cancelled`;
  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
      <Button variant="text" size="s" onPress={onBack}>Back to clients</Button>
      <View style={{gap: 4}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{name}</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{summary}</Text>
      </View>
      <Block title="Visits with you">
        {history.visits.length === 0 ? (
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>No visits with you yet.</Text>
        ) : history.visits.map((v) => (
          <Tonal key={v.id} style={{gap: 6}} pad={12}>
            <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
              <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{`${dayOf(v.startMs, tz)}, ${timeOf(v.startMs, tz)}`}</Text>
              <VisitStatus status={v.status} />
            </View>
          </Tonal>
        ))}
      </Block>
      <Block title="Notes">
        {notes.length === 0 ? (
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>No notes you can read for this client.</Text>
        ) : notes.map((n) => (
          <Tonal key={textOf(n.id, '')} style={{gap: 4}} pad={12}>
            <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>{n.visibility === 'team' ? 'Team note' : 'Your note'}</Text>
            <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>{textOf(n.text, '')}</Text>
          </Tonal>
        ))}
      </Block>
    </ScrollView>
  );
}
