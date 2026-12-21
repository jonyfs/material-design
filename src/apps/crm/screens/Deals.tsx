import React from 'react';
import {View} from '../../../rn';
import {TextField} from '../../../components/forms/TextField';
import {Select} from '../../../components/forms/Select';
import {Autocomplete} from '../../../components/forms/Autocomplete';
import {Button} from '../../../components/buttons/Button';
import {Accordion} from '../../../components/collections/Accordion';
import {EmptyState} from '../../../components/collections/EmptyState';
import {List, ListItem} from '../../../components/collections/List';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, countLabel} from '../../_shared';
import {Txt} from '../kit';
import {crm, closeLabel, money0, OWNERS, COMPANIES, STAGE_LABEL, type CrmState, type Stage} from '../data';

const SORTS = [
  {label: 'Amount, high to low', value: 'amount-desc'}, {label: 'Amount, low to high', value: 'amount-asc'},
  {label: 'Name, A to Z', value: 'name-asc'}, {label: 'Closing soonest', value: 'close-asc'},
];

export function Deals() {
  const nav = useAppNav();
  const [s, set] = useAppState<CrmState, CrmState>();
  const [key, dir] = s.dealSort.split('-');
  const rows = crm.sortDeals(crm.filterDeals(s.deals, {query: s.dealQuery, owner: s.dealOwner}), key, dir);
  const groups = (crm.STAGES as Stage[]).map((st) => ({st, items: rows.filter((d) => d.stage === st)})).filter((g) => g.items.length);
  const total = rows.reduce((a, d) => a + d.amount, 0);
  return (
    <ScreenScroll maxWidth={800}>
      <Autocomplete variant="outlined" label="Search deals" value={s.dealQuery} freeSolo minChars={1} emptyText="No matching companies"
        options={COMPANIES.map((c) => ({label: c, value: c}))} onChangeText={(t) => set({dealQuery: t})} onSelect={(o) => set({dealQuery: o.label})} />
      <Select label="Owner" value={s.dealOwner} placeholder="All owners" options={[{label: 'All owners', value: ''}, ...OWNERS.map((o) => ({label: o, value: o}))]} onChange={(v) => set({dealOwner: v})} />
      <Select label="Sort by" value={s.dealSort} options={SORTS} onChange={(v) => set({dealSort: v})} />
      <SectionTitle>{`${countLabel(rows.length, 'deal')} worth ${money0(total)}`}</SectionTitle>
      {groups.length === 0 ? (
        <EmptyState compact variant="noResults" headline="No deals match" body="Try another owner or clear the search."
          action={{label: 'Clear filters', onPress: () => set({dealQuery: '', dealOwner: ''})}} />
      ) : (
        <Accordion key={groups.map((g) => g.st).join()} multiple variant="separated" defaultOpen={[groups[0].st]}
          items={groups.map((g) => ({
            key: g.st, title: STAGE_LABEL[g.st],
            supporting: `${countLabel(g.items.length, 'deal')} · ${money0(g.items.reduce((a, d) => a + d.amount, 0))}`,
            content: (
              <List>
                {g.items.map((d) => (
                  <ListItem key={d.id} headline={d.name} supporting={`${d.owner} · ${closeLabel(d.close)}`}
                    trailing={<Txt t="labelLarge">{money0(d.amount)}</Txt>}
                    onPress={() => nav.push({screen: 'deal', params: {id: d.id}, title: d.name})} />
                ))}
              </List>
            ),
          }))} />
      )}
    </ScreenScroll>
  );
}

export function NewDeal() {
  const nav = useAppNav();
  const [, set] = useAppState<CrmState, CrmState>();
  const [f, setF] = React.useState({name: '', company: '', amount: '', stage: 'lead'});
  const [tried, setTried] = React.useState(false);
  const errors = crm.validateDeal(f) as {name?: string; company?: string; amount?: string};
  const save = () => {
    setTried(true);
    if (Object.keys(errors).length) return;
    set((st: CrmState) => {
      const contact = st.contacts.find((c) => c.company === f.company) ?? st.contacts[0];
      const deal = {
        id: `new-deal-${st.seq.deal + 1}`, name: f.name.trim(), company: f.company.trim(), contactId: contact.id, stage: f.stage as Stage,
        amount: crm.parseAmount(f.amount), close: 30, owner: OWNERS[0], sourceTeam: 'SMB', ownerTeam: 'SMB',
      };
      return {deals: [deal, ...st.deals], seq: {...st.seq, deal: st.seq.deal + 1}, stageTab: deal.stage};
    });
    nav.back();
    nav.select('pipeline');
  };
  return (
    <ScreenScroll maxWidth={560}>
      <TextField variant="outlined" label="Deal name" value={f.name} required error={tried && !!errors.name} errorText={errors.name} onChangeText={(t) => setF({...f, name: t})} />
      <Autocomplete variant="outlined" label="Company" value={f.company} freeSolo minChars={0} error={tried && !!errors.company} errorText={errors.company}
        options={COMPANIES.map((c) => ({label: c, value: c}))} onChangeText={(t) => setF({...f, company: t})} onSelect={(o) => setF({...f, company: o.label})} />
      <TextField variant="outlined" label="Amount" value={f.amount} required prefix="$" keyboardType="decimal-pad" error={tried && !!errors.amount} errorText={errors.amount} onChangeText={(t) => setF({...f, amount: t})} />
      <Select label="Starting stage" value={f.stage} options={(crm.OPEN as Stage[]).map((st) => ({label: STAGE_LABEL[st], value: st}))} onChange={(v) => setF({...f, stage: v})} />
      <View style={{gap: 8}}>
        <Button variant="filled" size="m" onPress={save}>Create deal</Button>
        <Button variant="text" size="m" onPress={nav.back}>Cancel</Button>
      </View>
    </ScreenScroll>
  );
}
