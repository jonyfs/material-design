import React from 'react';
import {View} from '../../../rn';
import {Button} from '../../../components/buttons/Button';
import {Dialog} from '../../../components/collections/Dialog';
import {Timeline} from '../../../components/collections/Timeline';
import {AppointmentCard} from '../../../components/collections/AppointmentCard';
import {Divider} from '../../../components/core/Divider';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, fixtures as f, type Route} from '../../_shared';
import {NOW, logic, patient, serviceNames, staffName} from '../data';
import type {ClinicState} from '../state';
import {KV, Muted} from '../ui';

export function VisitDetail({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set] = useAppState<ClinicState>();
  const v = s.visits.find((x) => x.id === route.params?.id) ?? s.visits[0];
  const [ask, setAsk] = React.useState(false);
  const open = v.status === 'scheduled' || v.status === 'confirmed';
  const allowed = open && logic.canCancel(v.start, NOW);
  const cancel = () => {
    set({visits: s.visits.map((x) => (x.id === v.id ? {...x, status: 'cancelled'} : x)), toast: {screen: 'visits', msg: 'Visit cancelled', undo: {kind: 'cancel', id: v.id, was: v.status as 'scheduled' | 'confirmed'}}});
    setAsk(false);
    nav.back();
  };
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={640}>
        <AppointmentCard start={v.start} minutes={30} timeZone="UTC" client={{name: patient.name}} services={serviceNames(v.serviceIds)} staff={staffName(v.staffId)} status={v.status} />
        <View>
          <KV k="Date" v={f.formatDay(new Date(v.start))} />
          <KV k="Reason" v={v.reason} />
          <KV k="Documents" v={`${v.files ?? 0} attached`} />
          <KV k="Consent" v={v.signed ? 'Signed' : 'Not required for this demo visit'} />
        </View>
        <Divider />
        <SectionTitle>Before your visit</SectionTitle>
        <Timeline events={[
          {key: 'a', title: 'Visit booked', status: 'done', icon: 'event_available'},
          {key: 'b', title: 'Check your camera and microphone', status: open ? 'current' : 'done', icon: 'videocam'},
          {key: 'c', title: 'Join the demo video room', status: open ? 'upcoming' : 'done', icon: 'meeting_room'},
        ]} />
        {open ? (
          <>
            <Button variant="filled" size="m" onPress={() => nav.select('messages')}>Message the clinic</Button>
            <Button variant="outlined" size="m" disabled={!allowed} onPress={() => setAsk(true)}>Cancel visit</Button>
            {!allowed ? <Muted>Visits can be cancelled up to 2 hours before they start.</Muted> : null}
          </>
        ) : null}
      </ScreenScroll>
      <Dialog open={ask} headline="Cancel this visit?" onDismiss={() => setAsk(false)}
        actions={<><Button variant="text" size="m" onPress={() => setAsk(false)}>Keep visit</Button><Button variant="filled" size="m" onPress={cancel}>Cancel visit</Button></>}>
        {`Your visit with ${staffName(v.staffId)} will be removed. You can undo this right after.`}
      </Dialog>
    </View>
  );
}
