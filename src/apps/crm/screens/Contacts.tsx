import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Autocomplete} from '../../../components/forms/Autocomplete';
import {Select} from '../../../components/forms/Select';
import {TextField} from '../../../components/forms/TextField';
import {MaskedField} from '../../../components/forms/MaskedField';
import {SegmentedList} from '../../../components/expressive/SegmentedList';
import {Pagination} from '../../../components/navigation/Pagination';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, countLabel, type Route} from '../../_shared';
import {Txt, Face, Row} from '../kit';
import {crm, COMPANIES, money0, STAGE_LABEL, type Contact, type CrmState} from '../data';

const PAGE = 6;

export function Contacts() {
  const nav = useAppNav();
  const [s, set] = useAppState<CrmState, CrmState>();
  const q = s.contactQuery.trim().toLowerCase();
  const list = s.contacts.filter((c) => (!s.contactCompany || c.company === s.contactCompany) && (!q || `${c.name} ${c.company} ${c.email}`.toLowerCase().includes(q)));
  const pg = crm.paginate(list, s.contactPage, PAGE);
  const open = (c: Contact) => nav.push({screen: 'contact', params: {id: c.id}, title: c.name});
  return (
    <ScreenScroll maxWidth={720}>
      <Autocomplete variant="outlined" label="Search contacts" value={s.contactQuery} freeSolo minChars={1} emptyText="No matching contacts"
        options={s.contacts.map((c) => ({label: c.name, value: c.id, supporting: c.company}))}
        onChangeText={(t) => set({contactQuery: t, contactPage: 1})} onSelect={(o) => set({contactQuery: o.label, contactPage: 1})} />
      <Select label="Company" value={s.contactCompany} placeholder="All companies"
        options={[{label: 'All companies', value: ''}, ...COMPANIES.map((c) => ({label: c, value: c}))]} onChange={(v) => set({contactCompany: v, contactPage: 1})} />
      <SectionTitle>{`${countLabel(list.length, 'contact')}${list.length ? `, showing ${pg.from} to ${pg.to}` : ''}`}</SectionTitle>
      {list.length === 0 ? (
        <EmptyState compact variant="noResults" headline="No contacts match" body="Clear the search or pick another company."
          action={{label: 'Clear filters', onPress: () => set({contactQuery: '', contactCompany: '', contactPage: 1})}} />
      ) : (
        <SegmentedList items={pg.items.map((c) => ({
          headline: c.name, supporting: `${c.role} · ${c.company}`, leading: <Face name={c.name} />,
          trailing: c.starred ? <Icon name="star" /> : undefined,
        }))} onSelect={(i) => open(pg.items[i])} />
      )}
      <Pagination page={pg.page} pageCount={pg.pageCount} onChange={(p) => set({contactPage: p})} />
    </ScreenScroll>
  );
}

export function ContactDetail({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set] = useAppState<CrmState, CrmState>();
  const c = s.contacts.find((x) => x.id === route.params?.id);
  if (!c) return <EmptyState variant="error" headline="Contact not found" action={{label: 'Go back', onPress: nav.back}} />;
  const mine = s.deals.filter((d) => d.contactId === c.id);
  return (
    <ScreenScroll maxWidth={640}>
      <Card variant="filled" style={{padding: 16, gap: 8, alignItems: 'flex-start'}}>
        <Face name={c.name} size="xl" />
        <Txt t="headlineSmall" role="header">{c.name}</Txt>
        <Txt c="onSurfaceVariant">{`${c.role} at ${c.company}`}</Txt>
        <Txt>{c.email}</Txt>
        <Txt c="onSurfaceVariant">{`ZIP code ${c.zip}`}</Txt>
        <Row>
          <Button variant={c.starred ? 'filled' : 'tonal'} size="m" icon={<Icon name="star" />}
            onPress={() => set((st: CrmState) => ({contacts: st.contacts.map((x) => (x.id === c.id ? {...x, starred: !x.starred} : x))}))}>{c.starred ? 'Starred' : 'Star contact'}</Button>
        </Row>
      </Card>
      <SectionTitle>{`Deals (${mine.length})`}</SectionTitle>
      {mine.length === 0 ? <Txt c="onSurfaceVariant">No deals with this contact yet.</Txt> : (
        <SegmentedList items={mine.map((d) => ({headline: d.name, supporting: STAGE_LABEL[d.stage], trailing: <Txt t="labelLarge">{money0(d.amount)}</Txt>}))}
          onSelect={(i) => nav.push({screen: 'deal', params: {id: mine[i].id}, title: mine[i].name})} />
      )}
    </ScreenScroll>
  );
}

export function NewContact() {
  const nav = useAppNav();
  const [, set] = useAppState<CrmState, CrmState>();
  const [f, setF] = React.useState({name: '', email: '', company: '', zip: ''});
  const [tried, setTried] = React.useState(false);
  const [zipOk, setZipOk] = React.useState(false);
  const errors = {
    name: f.name.trim().length < 2 ? 'Enter the full name' : '',
    email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim()) ? '' : 'Enter an email such as name@example.com',
    company: f.company ? '' : 'Choose a company',
    zip: zipOk ? '' : 'Enter a 5 digit ZIP code',
  };
  const save = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    // Ids come from a counter in the state, never from the list length.
    set((st: CrmState) => ({seq: {...st.seq, contact: st.seq.contact + 1}, contacts: [{id: `new-contact-${st.seq.contact + 1}`, name: f.name.trim(), first: f.name.trim().split(' ')[0], email: f.email.trim(), company: f.company, role: 'New contact', zip: f.zip.replace(/\D/g, ''), starred: false}, ...st.contacts], contactPage: 1, contactQuery: '', contactCompany: ''}));
    nav.back();
  };
  return (
    <ScreenScroll maxWidth={560}>
      <TextField variant="outlined" label="Full name" value={f.name} required error={tried && !!errors.name} errorText={errors.name} onChangeText={(t) => setF({...f, name: t})} />
      <TextField variant="outlined" label="Email" value={f.email} required keyboardType="email-address" error={tried && !!errors.email} errorText={errors.email} onChangeText={(t) => setF({...f, email: t})} />
      <Select label="Company" value={f.company} placeholder="Choose a company" error={tried && !!errors.company} errorText={errors.company}
        options={COMPANIES.map((c) => ({label: c, value: c}))} onChange={(v) => setF({...f, company: v})} />
      <MaskedField format="zipUS" label="ZIP code" value={f.zip} required onChangeText={(raw) => setF({...f, zip: raw})} onValidChange={setZipOk} supporting={tried && errors.zip ? errors.zip : undefined} />
      <View style={{gap: 8}}>
        <Button variant="filled" size="m" onPress={save}>Save contact</Button>
        <Button variant="text" size="m" onPress={nav.back}>Cancel</Button>
      </View>
    </ScreenScroll>
  );
}
