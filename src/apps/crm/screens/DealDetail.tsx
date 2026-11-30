import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Divider} from '../../../components/core/Divider';
import {Button} from '../../../components/buttons/Button';
import {Icon} from '../../../components/core/Icon';
import {Stepper} from '../../../components/navigation/Stepper';
import {Accordion} from '../../../components/collections/Accordion';
import {Dialog} from '../../../components/collections/Dialog';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, useAppNav, useAppState, type Route} from '../../_shared';
import {Txt, Row} from '../kit';
import {MoveSnack, moveDeal} from '../parts';
import {crm, closeLabel, money0, STAGE_LABEL, type CrmState, type Stage} from '../data';

const PATH: Stage[] = ['lead', 'qualified', 'proposal', 'negotiation', 'won'];

export function DealDetail({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set] = useAppState<CrmState, CrmState>();
  const [confirm, setConfirm] = React.useState(false);
  const deal = s.deals.find((d) => d.id === route.params?.id);
  if (!deal) return <EmptyState variant="error" headline="Deal not found" body="It may have been removed." action={{label: 'Go back', onPress: nav.back}} />;
  const contact = s.contacts.find((c) => c.id === deal.contactId);
  const linked = s.tasks.filter((t) => t.dealId === deal.id);
  const next = crm.advance(deal.stage) as Stage | null;
  const prev = crm.retreat(deal.stage) as Stage | null;
  const active = PATH.indexOf(deal.stage);
  const closed = deal.stage === 'won' || deal.stage === 'lost';
  const lostFromPath = deal.stage === 'lost';
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={640}>
        <Card variant="filled" style={{padding: 16, gap: 4}}>
          <Txt t="headlineSmall" role="header">{deal.name}</Txt>
          <Txt c="onSurfaceVariant">{`${deal.company} · owned by ${deal.owner}`}</Txt>
          <Txt t="displaySmall" c="primary">{money0(deal.amount)}</Txt>
          <Txt c="onSurfaceVariant">{`Stage: ${STAGE_LABEL[deal.stage]} · Expected close ${closeLabel(deal.close)}`}</Txt>
        </Card>
        {lostFromPath ? (
          <Txt c="error">This deal was lost. Reopen it to continue working on it.</Txt>
        ) : (
          <Stepper orientation="vertical" active={active} steps={PATH.map((p) => ({label: STAGE_LABEL[p]}))}
            onStepPress={(i) => moveDeal(set, deal.id, PATH[i], 'detail')} />
        )}
        <Row>
          {prev ? <Button variant="outlined" size="m" icon={<Icon name="arrow_back" />} onPress={() => moveDeal(set, deal.id, prev, 'detail')}>{lostFromPath ? 'Reopen as lead' : `Back to ${STAGE_LABEL[prev]}`}</Button> : null}
          {next ? <Button variant="filled" size="m" icon={<Icon name="arrow_forward" />} onPress={() => moveDeal(set, deal.id, next, 'detail')}>{`Move to ${STAGE_LABEL[next]}`}</Button> : null}
          {!closed ? <Button variant="text" size="m" onPress={() => setConfirm(true)}>Mark as lost</Button> : null}
        </Row>
        <Divider />
        <Accordion multiple defaultOpen={['contact']} items={[
          {key: 'contact', title: 'Primary contact', supporting: contact?.name, content: contact ? (
            <View style={{gap: 8, paddingBottom: 8}}>
              <Txt>{`${contact.role} at ${contact.company}`}</Txt>
              <Txt c="onSurfaceVariant">{contact.email}</Txt>
              <Row><Button variant="tonal" size="m" onPress={() => nav.push({screen: 'contact', params: {id: contact.id}, title: contact.name})}>{`View ${contact.name}`}</Button></Row>
            </View>
          ) : <Txt>No contact linked.</Txt>},
          {key: 'tasks', title: `Linked tasks (${linked.length})`, content: linked.length ? (
            <View style={{gap: 6, paddingBottom: 8}}>
              {linked.map((t) => <Txt key={t.id}>{`${t.done ? 'Done' : crm.taskDue(t.due)}: ${t.title}`}</Txt>)}
              <Row><Button variant="text" size="m" onPress={() => nav.select('tasks')}>Open tasks</Button></Row>
            </View>
          ) : <Txt>No tasks yet. Add one from Tasks.</Txt>},
        ]} />
        <View style={{height: 72}} />
      </ScreenScroll>
      <MoveSnack scope="detail" bottom={16} />
      <Dialog open={confirm} headline="Mark this deal as lost?" onDismiss={() => setConfirm(false)}
        actions={<><Button variant="text" size="m" onPress={() => setConfirm(false)}>Keep open</Button><Button variant="filled" size="m" onPress={() => { setConfirm(false); moveDeal(set, deal.id, 'lost', 'detail'); }}>Mark as lost</Button></>}>
        {`${deal.name} leaves the open pipeline. You can reopen it as a lead later.`}
      </Dialog>
    </View>
  );
}
