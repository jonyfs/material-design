import React from 'react';
import {View} from '../../rn';
import {Card} from '../../components/core/Card';
import {Button} from '../../components/buttons/Button';
import {Icon} from '../../components/core/Icon';
import {Snackbar} from '../../components/collections/Snackbar';
import {useAppState} from '../_shared';
import {Txt, Row} from './kit';
import {crm, closeLabel, money0, STAGE_LABEL, type CrmState, type Deal, type Stage} from './data';

type Set = ReturnType<typeof useAppState<CrmState, CrmState>>[1];

/** Moves a deal and records the move that the Undo snackbar of `scope` will revert. */
export function moveDeal(set: Set, id: string, to: Stage, scope: string) {
  set((s: CrmState) => {
    const d = s.deals.find((x) => x.id === id);
    if (!d || d.stage === to) return {};
    const seq = s.moveSeq + 1;
    return {deals: crm.moveStage(s.deals, id, to), moveSeq: seq, moveUndo: {dealId: id, from: d.stage, to, seq, scope}};
  });
}

/** Undo snackbar for stage moves. Each screen passes its own scope, so only the screen that moved the deal shows it. */
export function MoveSnack({scope, bottom = 88}: {scope: string; bottom?: number}) {
  const [s, set] = useAppState<CrmState, CrmState>();
  const u = s.moveUndo && s.moveUndo.scope === scope ? s.moveUndo : null;
  const deal = u ? s.deals.find((d) => d.id === u.dealId) : null;
  const undo = () => set((st: CrmState) => {
    const cur = st.moveUndo;
    if (!cur || cur.seq !== u?.seq) return {};
    const d = st.deals.find((x) => x.id === cur.dealId);
    // Revert only the move that made this snackbar, and only if the deal is still where that move left it.
    return d && d.stage === cur.to ? {deals: crm.moveStage(st.deals, cur.dealId, cur.from), moveUndo: null} : {moveUndo: null};
  });
  return (
    <View pointerEvents="box-none" style={{position: 'absolute', left: 0, right: 0, bottom}}>
      <Snackbar inline open={!!u && !!deal} style={{marginHorizontal: 16}} action={{label: 'Undo', onPress: undo}}
        onDismiss={() => set((st: CrmState) => (st.moveUndo?.seq === u?.seq ? {moveUndo: null} : {}))}>
        {u && deal ? `Moved ${deal.name} to ${STAGE_LABEL[u.to]}` : ''}
      </Snackbar>
    </View>
  );
}

/** A deal summary with the stage buttons. The card itself is not pressable: Open and the move buttons are. */
export function DealCard({deal, scope, onOpen}: {deal: Deal; scope: string; onOpen: () => void}) {
  const [, set] = useAppState<CrmState, CrmState>();
  const next = crm.advance(deal.stage) as Stage | null;
  const prev = crm.retreat(deal.stage) as Stage | null;
  return (
    <Card variant="outlined" style={{padding: 16, gap: 8}}>
      <Txt t="titleMedium">{deal.name}</Txt>
      <Txt c="onSurfaceVariant">{`${deal.company} · ${deal.owner}`}</Txt>
      <Row gap={16}>
        <Txt t="titleSmall" c="primary">{money0(deal.amount)}</Txt>
        <Txt t="bodySmall" c="onSurfaceVariant">{`Close ${closeLabel(deal.close)}`}</Txt>
      </Row>
      <Row>
        <Button variant="text" size="m" onPress={onOpen}>{`Open ${deal.name}`}</Button>
        {prev ? <Button variant="outlined" size="m" icon={<Icon name="arrow_back" />} onPress={() => moveDeal(set, deal.id, prev, scope)}>{`Back to ${STAGE_LABEL[prev]}`}</Button> : null}
        {next ? <Button variant="tonal" size="m" icon={<Icon name="arrow_forward" />} onPress={() => moveDeal(set, deal.id, next, scope)}>{`Move to ${STAGE_LABEL[next]}`}</Button> : null}
      </Row>
    </Card>
  );
}
