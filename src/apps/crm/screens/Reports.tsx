import React from 'react';
import {View} from '../../../rn';
import {BarChart} from '../../../components/charts/BarChart';
import {ChordChart} from '../../../components/charts/ChordChart';
import {CirclePackChart} from '../../../components/charts/CirclePackChart';
import {Tabs} from '../../../components/navigation/Tabs';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, Grid, useAppState, countLabel} from '../../_shared';
import {Stat, Txt} from '../kit';
import {crm, money0, OWNERS, STAGE_LABEL, type CrmState, type Stage} from '../data';

export function Reports() {
  const [s, set] = useAppState<CrmState, CrmState>();
  const won = s.deals.filter((d) => d.stage === 'won');
  const wonTotal = won.reduce((a, d) => a + d.amount, 0);
  const byStage = ([...(crm.OPEN as Stage[]), 'won'] as Stage[]).map((st) => ({st, v: s.deals.filter((d) => d.stage === st).reduce((a, d) => a + d.amount, 0)}));
  const flows = crm.teamFlows(s.deals) as {nodes: string[]; links: {from: string; to: string; value: number}[]};
  const pack = crm.packByCompany(s.deals) as {label: string; value: number}[];
  return (
    <ScreenScroll maxWidth={800}>
      <Grid minItem={150}>
        <Stat label="Won revenue" value={money0(wonTotal)} hint={countLabel(won.length, 'won deal')} />
        <Stat label="Average won deal" value={won.length ? money0(Math.round(wonTotal / won.length)) : 'No won deals'} />
        <Stat label="Win rate" value={`${crm.winRate(s.deals)}%`} />
      </Grid>
      <Tabs activeKey={s.reportTab} onChange={(k) => set({reportTab: k})} tabs={[{key: 'overview', label: 'Overview'}, {key: 'teams', label: 'Teams'}, {key: 'accounts', label: 'Accounts'}]} />
      {s.reportTab === 'overview' ? (
        <>
          <SectionTitle>Value by stage (thousands of dollars)</SectionTitle>
          <BarChart title="Value by stage" orientation="horizontal" unit="k" height={240} labels={byStage.map((b) => STAGE_LABEL[b.st])} series={[{label: 'Value', data: byStage.map((b) => Math.round(b.v / 100000))}]} />
          <SectionTitle>Won revenue by owner (thousands of dollars)</SectionTitle>
          <BarChart title="Won revenue by owner" unit="k" height={200} labels={OWNERS.map((o) => o.split(' ')[0])}
            series={[{label: 'Won', data: OWNERS.map((o) => Math.round(won.filter((d) => d.owner === o).reduce((a, d) => a + d.amount, 0) / 100000))}]} />
        </>
      ) : null}
      {s.reportTab === 'teams' ? (
        <>
          <SectionTitle>Hand-offs between teams</SectionTitle>
          <Txt c="onSurfaceVariant">A ribbon is a deal sourced by one team and owned by another.</Txt>
          {flows.links.length ? (
            <View style={{alignItems: 'center'}}><ChordChart title="Deal hand-offs between teams" nodes={flows.nodes} links={flows.links} size={280} /></View>
          ) : <EmptyState compact variant="empty" headline="No hand-offs" body="Every deal is owned by the team that sourced it." />}
        </>
      ) : null}
      {s.reportTab === 'accounts' ? (
        <>
          <SectionTitle>Open pipeline by account</SectionTitle>
          {pack.length ? (
            <>
              <View style={{alignItems: 'center'}}><CirclePackChart title="Open pipeline by account" nodes={pack} size={280} /></View>
              {pack.slice(0, 5).map((p, i) => <Txt key={p.label}>{`${i + 1}. ${p.label}: ${money0(p.value)}`}</Txt>)}
            </>
          ) : <EmptyState compact variant="empty" headline="No open deals" body="Create a deal to see accounts here." />}
        </>
      ) : null}
    </ScreenScroll>
  );
}
