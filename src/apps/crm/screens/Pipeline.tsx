import React from 'react';
import {View} from '../../../rn';
import {FunnelChart} from '../../../components/charts/FunnelChart';
import {Tabs} from '../../../components/navigation/Tabs';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, Grid, useAppNav, useAppState, countLabel} from '../../_shared';
import {Stat, Txt} from '../kit';
import {DealCard, MoveSnack} from '../parts';
import {crm, money0, STAGE_LABEL, type CrmState, type Stage} from '../data';

export function Pipeline() {
  const nav = useAppNav();
  const [s, set] = useAppState<CrmState, CrmState>();
  const open = s.deals.filter((d) => (crm.OPEN as string[]).includes(d.stage));
  const inStage = s.deals.filter((d) => d.stage === s.stageTab);
  const tabs = (crm.STAGES as Stage[]).map((st) => ({key: st, label: `${STAGE_LABEL[st]} ${s.deals.filter((d) => d.stage === st).length}`}));
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll>
        <Txt t="labelSmall" c="onSurfaceVariant">Demo data: invented companies and amounts.</Txt>
        <Grid minItem={150}>
          <Stat label="Open pipeline" value={money0(open.reduce((a, d) => a + d.amount, 0))} hint={countLabel(open.length, 'open deal')} />
          <Stat label="Weighted forecast" value={money0(crm.weighted(s.deals))} hint="Amount times stage probability" />
          <Stat label="Win rate" value={`${crm.winRate(s.deals)}%`} hint="Won of closed deals" />
        </Grid>
        <SectionTitle>Funnel</SectionTitle>
        <FunnelChart title="Pipeline funnel" stages={crm.funnel(s.deals)} height={230} />
        <SectionTitle>Deals by stage</SectionTitle>
        <Tabs scrollable activeKey={s.stageTab} tabs={tabs} onChange={(k) => set({stageTab: k})} />
        {inStage.length === 0 ? (
          <EmptyState compact variant="empty" icon="inbox" headline={`No deals in ${STAGE_LABEL[s.stageTab as Stage]}`} body="Move a deal here from another stage, or start a new one."
            action={{label: 'New deal', onPress: () => nav.push({screen: 'newdeal', title: 'New deal'})}} />
        ) : inStage.map((d) => (
          <DealCard key={d.id} deal={d} scope="pipeline" onOpen={() => nav.push({screen: 'deal', params: {id: d.id}, title: d.name})} />
        ))}
        <View style={{height: 72}} />
      </ScreenScroll>
      <MoveSnack scope="pipeline" />
    </View>
  );
}
