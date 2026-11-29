import React from 'react';
import {View} from '../../../rn';
import {Icon} from '../../../components/core/Icon';
import {Accordion} from '../../../components/collections/Accordion';
import {Banner} from '../../../components/collections/Banner';
import {List, ListItem} from '../../../components/collections/List';
import {Snackbar} from '../../../components/collections/Snackbar';
import {FileUpload, type UploadFile} from '../../../components/forms/FileUpload';
import {Card} from '../../../components/core/Card';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, fixtures as f, type Route} from '../../_shared';
import {records} from '../data';
import type {ClinicState} from '../state';
import {KV, Muted, Deco} from '../ui';
import {ScrollView} from '../../../rn';
import {Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {LineChart} from '../../../components/charts/LineChart';

export function Records() {
  const nav = useAppNav();
  const [open, setOpen] = useAppState<ClinicState, string[]>((s) => s.sideRecords);
  const [files, setFiles] = React.useState<UploadFile[]>([]);
  const [note, setNote] = React.useState(false);
  const pick = () => { const n = files.length + 1; setFiles([...files, {key: `u${n}`, name: `demo-scan-${n}.png`, size: 120000 * n, status: 'done'}]); setNote(true); };
  return (
    <ScreenScroll maxWidth={720}>
      <Banner tone="warning" icon="info" title="Demo records">These entries are invented placeholders, not real results.</Banner>
      <Accordion multiple open={open} onChange={(k) => setOpen({sideRecords: k})} variant="separated"
        items={records.map((c) => ({
          key: c.key, title: c.title, supporting: c.supporting,
          content: (
            <List>
              {c.items.map((r) => (
                <ListItem key={r.id} headline={r.name} supporting={f.formatDay(f.daysFromAnchor(r.date))}
                  leading={<Deco><Icon name="description" /></Deco>}
                  onPress={() => nav.push({screen: 'record', params: {id: r.id}, title: r.name})} />
              ))}
            </List>
          ),
        }))} />
      <SectionTitle>Add a document</SectionTitle>
      <Card variant="outlined" style={{padding: 12}}>
        <FileUpload files={files} label="Upload a record" accept="PDF or PNG" maxSizeMB={5} multiple onPick={pick} onRemove={(k) => setFiles(files.filter((x) => x.key !== k))} />
      </Card>
      <Snackbar inline open={note} action={{label: 'Dismiss', onPress: () => setNote(false)}} onDismiss={() => setNote(false)}>Document added to this session</Snackbar>
      <Muted>Uploads stay in memory for this demo and are never sent anywhere.</Muted>
    </ScreenScroll>
  );
}

export function RecordDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const all = records.flatMap((c) => c.items.map((i) => ({...i, cat: c.title})));
  const r = all.find((x) => x.id === route.params?.id) ?? all[0];
  const trend = [5.1, 5.3, 5.2, 5.5, 5.4, 5.6];
  return (
    <ScreenScroll maxWidth={640}>
      <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{r.name}</Text>
      <View>
        <KV k="Category" v={r.cat} />
        <KV k="Date" v={f.formatDay(f.daysFromAnchor(r.date))} />
        <KV k="Summary" v={r.detail} />
      </View>
      <SectionTitle>Demo trend</SectionTitle>
      <LineChart height={160} labels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} series={[{label: 'Demo value', data: trend}]} title="Invented demo values over six months" />
      <Muted>Invented numbers for illustration only.</Muted>
    </ScreenScroll>
  );
}
