import React from 'react';
import {View, Pressable} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Stepper} from '../../../components/navigation/Stepper';
import {RadarChart} from '../../../components/charts/RadarChart';
import {Rating} from '../../../components/forms/Rating';
import {Radio} from '../../../components/forms/Radio';
import {StaffPicker} from '../../../components/forms/StaffPicker';
import {Select} from '../../../components/forms/Select';
import {TimeSlotPicker} from '../../../components/forms/TimeSlotPicker';
import {SignaturePad} from '../../../components/forms/SignaturePad';
import {TextField} from '../../../components/forms/TextField';
import {Banner} from '../../../components/collections/Banner';
import {Dialog} from '../../../components/collections/Dialog';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, fixtures as f, type Route} from '../../_shared';
import {Txt, Row, Toast} from '../kit';
import {hr, STAFF, STAGE_LABEL, jobOf, money0, dayLabel, type Candidate, type HrState, type Stage} from '../data';

const REASONS = ['Not the right fit', 'Salary expectations', 'Withdrew from the process'];
const patch = (st: HrState, id: string, p: Partial<Candidate>) => ({candidates: st.candidates.map((c) => (c.id === id ? {...c, ...p} : c))});

export function CandidateDetail({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set] = useAppState<HrState, HrState>();
  const [dialog, setDialog] = React.useState(false);
  const [reason, setReason] = React.useState(REASONS[0]);
  const c = s.candidates.find((x) => x.id === route.params?.id);
  if (!c) return <EmptyState variant="error" headline="Candidate not found" action={{label: 'Go back', onPress: nav.back}} />;
  const job = jobOf(c.jobId);
  const next = hr.advance(c.stage) as Stage | null;
  const prev = hr.retreat(c.stage) as Stage | null;
  const rejected = c.stage === 'rejected';
  const u = s.rejectUndo && s.rejectUndo.id === c.id ? s.rejectUndo : null;
  const move = (to: Stage) => set((st: HrState) => patch(st, c.id, {stage: to, offer: to === 'offer' && c.offer == null ? job.range[0] + 5000 : c.offer}));
  const reject = () => {
    setDialog(false);
    set((st: HrState) => ({...patch(st, c.id, {stage: 'rejected'}), seq: {...st.seq, undo: st.seq.undo + 1}, rejectUndo: {id: c.id, from: c.stage, n: st.seq.undo + 1}}));
  };
  const undo = () => set((st: HrState) => {
    const k = st.rejectUndo;
    const cur = st.candidates.find((x) => x.id === k?.id);
    return k && cur && cur.stage === 'rejected' ? {...patch(st, k.id, {stage: k.from}), rejectUndo: null} : {rejectUndo: null};
  });
  const sc = hr.score(c.ratings);
  const rate = (k: keyof Candidate['ratings'], label: string) => (
    <Row gap={12}><View style={{minWidth: 120}}><Txt t="labelLarge">{label}</Txt></View>
      <Rating label={label} value={c.ratings[k]} onChange={(v) => set((st: HrState) => patch(st, c.id, {ratings: {...c.ratings, [k]: v === c.ratings[k] ? 0 : v}}))} /></Row>
  );
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={680}>
        <Card variant="filled" style={{padding: 16, gap: 4}}>
          <Txt t="headlineSmall" role="header">{c.name}</Txt>
          <Txt c="onSurfaceVariant">{`${job.title} · ${c.email}`}</Txt>
          <Txt>{`Expects ${money0(c.expected)} (${hr.salaryFit(job.range, c.expected)} the ${money0(job.range[0])} to ${money0(job.range[1])} range)`}</Txt>
          <Txt c="onSurfaceVariant">{`Applied ${dayLabel(c.applied)} · Resume ${c.resume ?? 'not attached'}`}</Txt>
        </Card>
        {rejected ? <Banner tone="error" title="Rejected">This candidate left the process. Reopen to continue.</Banner>
          : <Stepper orientation="vertical" active={hr.PATH.indexOf(c.stage)} steps={(hr.PATH as Stage[]).map((p) => ({label: STAGE_LABEL[p]}))} />}
        <Row>
          {prev ? <Button variant="outlined" size="m" icon={<Icon name="arrow_back" />} onPress={() => move(prev)}>{rejected ? 'Reopen' : `Back to ${STAGE_LABEL[prev]}`}</Button> : null}
          {c.stage === 'offer' ? <Button variant="filled" size="m" onPress={() => nav.push({screen: 'offer', params: {id: c.id}, title: 'Offer'})}>Review offer</Button>
            : next ? <Button variant="filled" size="m" icon={<Icon name="arrow_forward" />} onPress={() => move(next)}>{`Move to ${STAGE_LABEL[next]}`}</Button> : null}
          {c.stage === 'interview' || c.stage === 'screen' ? <Button variant="tonal" size="m" icon={<Icon name="event" />} onPress={() => nav.push({screen: 'schedule', params: {id: c.id}, title: 'Schedule interview'})}>Schedule interview</Button> : null}
          {!rejected && c.stage !== 'hired' ? <Button variant="text" size="m" onPress={() => setDialog(true)}>Reject</Button> : null}
        </Row>
        <SectionTitle>{`Scorecard${sc ? `: ${sc} of 5` : ''}`}</SectionTitle>
        <View style={{alignItems: 'center'}}>
          <RadarChart title="Scorecard" axes={['Skills', 'Communication', 'Culture']} max={5} size={240} series={[{label: c.name, data: [c.ratings.skills, c.ratings.communication, c.ratings.culture]}]} />
        </View>
        {rate('skills', 'Skills')}{rate('communication', 'Communication')}{rate('culture', 'Culture')}
        <View style={{height: 72}} />
      </ScreenScroll>
      <Toast text={u ? (rejected ? `Rejected ${c.name}` : `${c.name} was already reopened`) : null} onUndo={u && rejected ? undo : undefined} onDismiss={() => set({rejectUndo: null})} />
      <Dialog open={dialog} headline="Reject this candidate?" onDismiss={() => setDialog(false)}
        actions={<><Button variant="text" size="m" onPress={() => setDialog(false)}>Keep in process</Button><Button variant="filled" size="m" onPress={reject}>Reject</Button></>}>
        <View style={{gap: 4}}>
          {REASONS.map((r) => (
            <Pressable key={r} accessibilityRole="radio" accessibilityState={{checked: reason === r}} onPress={() => setReason(r)} style={{flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48}}>
              <Radio selected={reason === r} onSelect={() => setReason(r)} /><Txt>{r}</Txt>
            </Pressable>
          ))}
        </View>
      </Dialog>
    </View>
  );
}

const iso = (day: number, start: number) => new Date(Date.UTC(2026, 5, 15 + day, 0, 0) + start * 60000).toISOString();
const SLOTS = Array.from({length: 16}, (_, i) => 9 * 60 + i * 30);
const LEN = 45;

export function Schedule({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set] = useAppState<HrState, HrState>();
  const c = s.candidates.find((x) => x.id === route.params?.id);
  const [staff, setStaff] = React.useState<string | null>(null);
  const [day, setDay] = React.useState('1');
  const [slot, setSlot] = React.useState('');
  if (!c) return <EmptyState variant="error" headline="Candidate not found" action={{label: 'Go back', onPress: nav.back}} />;
  const d = Number(day);
  const slots = SLOTS.map((m) => ({start: iso(d, m), available: !!staff && !hr.hasConflict(s.interviews, {interviewerId: staff, day: d, start: m, minutes: LEN})}));
  const picked = slot ? SLOTS.find((m) => iso(d, m) === slot) : undefined;
  const confirm = () => {
    if (!staff || picked === undefined || hr.hasConflict(s.interviews, {interviewerId: staff, day: d, start: picked, minutes: LEN})) return;
    set((st: HrState) => ({interviews: [...st.interviews, {id: `i${st.seq.intv + 1}`, candidateId: c.id, interviewerId: staff, day: d, start: picked, minutes: LEN}], seq: {...st.seq, intv: st.seq.intv + 1}, interviewTab: 'upcoming'}));
    nav.back();
  };
  return (
    <ScreenScroll maxWidth={640}>
      <Txt c="onSurfaceVariant">{`Interview with ${c.name}, ${LEN} minutes. Times already booked for the interviewer are disabled.`}</Txt>
      <StaffPicker staff={STAFF} selected={staff} onSelect={(id) => { setStaff(id); setSlot(''); }} />
      <Select label="Day" value={day} options={[1, 2, 3, 4, 5].map((n) => ({label: dayLabel(n), value: String(n)}))} onChange={(v) => { setDay(v); setSlot(''); }} />
      {staff ? <TimeSlotPicker slots={slots} selected={slot} timeZone="UTC" locale="en-GB" onSelect={setSlot} /> : <Txt c="onSurfaceVariant">Choose an interviewer to see free times.</Txt>}
      <Button variant="filled" size="m" disabled={!staff || picked === undefined} onPress={confirm}>{picked !== undefined ? `Book ${hr.formatMinutes(picked)}` : 'Book interview'}</Button>
    </ScreenScroll>
  );
}

export function Offer({route}: {route: Route}) {
  const nav = useAppNav();
  const [s, set] = useAppState<HrState, HrState>();
  const c = s.candidates.find((x) => x.id === route.params?.id);
  const [amount, setAmount] = React.useState(c?.offer != null ? String(c.offer) : '');
  const [decision, setDecision] = React.useState<'accepted' | 'declined'>('accepted');
  const [signed, setSigned] = React.useState(false);
  if (!c) return <EmptyState variant="error" headline="Candidate not found" action={{label: 'Go back', onPress: nav.back}} />;
  const job = jobOf(c.jobId);
  const value = hr.parseSalary(amount) as number;
  const bad = Number.isNaN(value);
  const fit = bad ? null : hr.salaryFit(job.range, value);
  const canSave = !bad && (decision === 'declined' || signed);
  const save = () => {
    if (!canSave) return;
    set((st: HrState) => {
      if (decision === 'declined') return patch(st, c.id, {stage: 'rejected'});
      const n = st.seq.person + 1;
      return {...patch(st, c.id, {stage: 'hired', offer: value}), people: [...st.people, {id: `p${n}`, name: c.name, dept: job.dept, role: job.title, status: 'Active' as const}], seq: {...st.seq, person: n}};
    });
    nav.back();
  };
  return (
    <ScreenScroll maxWidth={600}>
      <Txt t="titleMedium" role="header">{`Offer for ${c.name}`}</Txt>
      <Txt c="onSurfaceVariant">{`${job.title}, salary range ${money0(job.range[0])} to ${money0(job.range[1])}. Demo data.`}</Txt>
      <TextField variant="outlined" label="Offered salary" prefix="$" value={amount} keyboardType="decimal-pad" error={bad} errorText="Enter a salary between 1 and 10,000,000" onChangeText={setAmount} />
      {fit && fit !== 'within' ? <Banner tone="warning" title={fit === 'below' ? 'Below the range' : 'Above the range'}>{`This offer is ${fit} the approved range for the role.`}</Banner> : null}
      {(['accepted', 'declined'] as const).map((d) => (
        <Pressable key={d} accessibilityRole="radio" accessibilityState={{checked: decision === d}} onPress={() => setDecision(d)} style={{flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48}}>
          <Radio selected={decision === d} onSelect={() => setDecision(d)} /><Txt>{d === 'accepted' ? 'Candidate accepted' : 'Candidate declined'}</Txt>
        </Pressable>
      ))}
      {decision === 'accepted' ? <SignaturePad label="Candidate signature" height={140} onChange={(p) => setSigned(!!p)} /> : null}
      <Button variant="filled" size="m" disabled={!canSave} onPress={save}>{decision === 'accepted' ? 'Accept and sign' : 'Record decline'}</Button>
      <Txt t="bodySmall" c="onSurfaceVariant">{`Recorded ${f.formatDay(f.daysFromAnchor(0))}.`}</Txt>
    </ScreenScroll>
  );
}
