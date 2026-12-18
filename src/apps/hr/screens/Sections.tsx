import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Select} from '../../../components/forms/Select';
import {TextField} from '../../../components/forms/TextField';
import {PasswordField} from '../../../components/forms/PasswordField';
import {RangeSlider} from '../../../components/forms/RangeSlider';
import {Accordion} from '../../../components/collections/Accordion';
import {Banner} from '../../../components/collections/Banner';
import {AppointmentCard} from '../../../components/collections/AppointmentCard';
import {EmptyState} from '../../../components/collections/EmptyState';
import {List, ListItem} from '../../../components/collections/List';
import {Tabs} from '../../../components/navigation/Tabs';
import {Calendar} from '../../../components/expressive/Calendar';
import {ViolinChart} from '../../../components/charts/ViolinChart';
import {BarChart} from '../../../components/charts/BarChart';
import {RadarChart} from '../../../components/charts/RadarChart';
import {TimelineChart} from '../../../components/charts/TimelineChart';
import {ScreenScroll, SectionTitle, Grid, useAppNav, useAppState} from '../../_shared';
import {Txt, Face, Stat, Toast} from '../kit';
import {hr, JOBS, DEPTS, STAFF, HISTORY, STAGE_LABEL, money0, dayLabel, jobOf, type HrState, type Stage} from '../data';

export function Jobs() {
  const nav = useAppNav();
  const [s, set] = useAppState<HrState, HrState>();
  const [pay, setPay] = React.useState<[number, number]>([40000, 130000]);
  const shown = JOBS.filter((j) => j.range[1] >= pay[0] && j.range[0] <= pay[1]);
  const stale = shown.filter((j) => -j.opened > 30);
  return (
    <ScreenScroll maxWidth={800}>
      <Txt t="labelSmall" c="onSurfaceVariant">Demo data: invented roles and salary ranges.</Txt>
      <RangeSlider min={40000} max={130000} step={5000} minGap={5000} value={pay} onChange={setPay} format={(n) => money0(n)} labels={['Lowest pay', 'Highest pay']} />
      <SectionTitle>{`${hr.countLabel(shown.length, 'open role')} in ${money0(pay[0])} to ${money0(pay[1])}`}</SectionTitle>
      {stale.length ? <Banner tone="warning" title={`${hr.countLabel(stale.length, 'role')} open for over 30 days`}>Review the pipeline or adjust the range.</Banner> : null}
      {shown.length === 0 ? <EmptyState compact variant="noResults" headline="No roles in this range" body="Widen the pay range." action={{label: 'Reset range', onPress: () => setPay([40000, 130000])}} /> : (
        <Accordion variant="separated" defaultOpen={[shown[0].id]} items={shown.map((j) => {
          const mine = s.candidates.filter((c) => c.jobId === j.id);
          const counts = hr.stageCounts(mine) as Record<Stage, number>;
          return {
            key: j.id, title: j.title, supporting: `${j.dept} · ${money0(j.range[0])} to ${money0(j.range[1])} · open ${-j.opened} days`,
            content: (
              <View style={{gap: 8, paddingBottom: 8}}>
                <Txt>{`${hr.countLabel(mine.length, 'candidate')}: ${(hr.PATH as Stage[]).map((p) => `${counts[p]} ${STAGE_LABEL[p].toLowerCase()}`).join(', ')}, ${counts.rejected} rejected`}</Txt>
                <View style={{flexDirection: 'row'}}><Button variant="tonal" size="m" onPress={() => { set({fJob: j.id}); nav.select('candidates'); }}>{`View ${j.title} candidates`}</Button></View>
              </View>
            ),
          };
        })} />
      )}
    </ScreenScroll>
  );
}

export function Interviews() {
  const nav = useAppNav();
  const [s, set] = useAppState<HrState, HrState>();
  const [w, setW] = React.useState(0);
  const list = [...s.interviews].sort((a, b) => a.day - b.day || a.start - b.start);
  const at = (day: number, m: number) => new Date(Date.UTC(2026, 5, 15 + day, 0, 0) + m * 60000).toISOString();
  const u = s.cancelUndo;
  const cancel = (id: string) => set((st: HrState) => {
    const index = st.interviews.findIndex((x) => x.id === id);
    if (index < 0) return {};
    return {interviews: st.interviews.filter((x) => x.id !== id), cancelUndo: {interview: st.interviews[index], index}};
  });
  const undo = () => set((st: HrState) => {
    const k = st.cancelUndo;
    if (!k) return {};
    // Restore only if the slot is still free and the interview was not re-created.
    if (st.interviews.some((x) => x.id === k.interview.id) || hr.hasConflict(st.interviews, k.interview)) return {cancelUndo: null};
    const next = [...st.interviews];
    next.splice(Math.min(k.index, next.length), 0, k.interview);
    return {interviews: next, cancelUndo: null};
  });
  const conflict = u ? hr.hasConflict(s.interviews, u.interview) : false;
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={800}>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} />
        <Tabs activeKey={s.interviewTab} onChange={(k) => set({interviewTab: k})} tabs={[{key: 'upcoming', label: `Upcoming ${list.length}`}, {key: 'calendar', label: 'Calendar'}]} />
        {s.interviewTab === 'upcoming' ? (
          list.length === 0 ? <EmptyState compact variant="empty" headline="No interviews scheduled" body="Schedule one from a candidate." action={{label: 'Open candidates', onPress: () => nav.select('candidates')}} /> :
          list.map((i) => {
            const c = s.candidates.find((x) => x.id === i.candidateId);
            const staff = STAFF.find((x) => x.id === i.interviewerId);
            return (
              <View key={i.id} style={{gap: 4}}>
                {w >= 520 ? (
                  <AppointmentCard start={at(i.day, i.start)} minutes={i.minutes} timeZone="UTC" locale="en-US" client={{name: c?.name ?? 'Candidate'}} services={[c ? jobOf(c.jobId).title : 'Interview']}
                    staff={staff?.name} status="scheduled" />
                ) : (
                  <Card variant="filled" style={{padding: 16, gap: 2}}>
                    <Txt t="titleMedium">{c?.name ?? 'Candidate'}</Txt>
                    <Txt c="onSurfaceVariant">{c ? jobOf(c.jobId).title : 'Interview'}</Txt>
                    <Txt>{`${dayLabel(i.day)}, ${hr.formatMinutes(i.start)} to ${hr.formatMinutes(i.start + i.minutes)}`}</Txt>
                    <Txt c="onSurfaceVariant">{`With ${staff?.name ?? 'interviewer'}`}</Txt>
                  </Card>
                )}
                <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
                  {c ? <Button variant="text" size="m" onPress={() => nav.push({screen: 'candidate', params: {id: c.id}, title: c.name})}>{`Open ${c.name}`}</Button> : null}
                  <Button variant="text" size="m" onPress={() => cancel(i.id)}>{`Cancel ${hr.formatMinutes(i.start)} on ${dayLabel(i.day)}`}</Button>
                </View>
              </View>
            );
          })
        ) : (
          <Calendar height={520} defaultView="list" defaultDate="2026-06-15" holidays={false} readOnly sidebar={false} hour12={false}
            events={list.map((i) => ({id: i.id, start: at(i.day, i.start), end: at(i.day, i.start + i.minutes), timeZone: 'UTC',
              description: STAFF.find((x) => x.id === i.interviewerId)?.name, ...{title: `Interview: ${s.candidates.find((c) => c.id === i.candidateId)?.name ?? ''}`}}))} />
        )}
        <View style={{height: 72}} />
      </ScreenScroll>
      <Toast text={u ? `Cancelled the ${hr.formatMinutes(u.interview.start)} interview` : null} onUndo={conflict ? undefined : undo} onDismiss={() => set({cancelUndo: null})} />
    </View>
  );
}

export function People() {
  const [s, set] = useAppState<HrState, HrState>();
  const [f, setF] = React.useState({name: '', email: '', dept: '', pw: ''});
  const [tried, setTried] = React.useState(false);
  const list = s.people.filter((p) => !s.peopleDept || p.dept === s.peopleDept);
  const errors = {
    name: f.name.trim().length < 2 ? 'Enter the full name' : '',
    email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim()) ? '' : 'Enter an email such as name@example.com',
    dept: f.dept ? '' : 'Choose a team',
    pw: (hr.passwordRules as {test: (v: string) => boolean}[]).every((r) => r.test(f.pw)) ? '' : 'Meet every password rule',
  };
  const invite = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    set((st: HrState) => ({people: [...st.people, {id: `p${st.seq.person + 1}`, name: f.name.trim(), dept: f.dept, role: 'New teammate', status: 'Invited' as const}], seq: {...st.seq, person: st.seq.person + 1}}));
    setF({name: '', email: '', dept: '', pw: ''});
    setTried(false);
  };
  return (
    <ScreenScroll maxWidth={720}>
      <Select label="Team" value={s.peopleDept} placeholder="Everyone" options={[{label: 'Everyone', value: ''}, ...DEPTS.map((d) => ({label: d, value: d}))]} onChange={(v) => set({peopleDept: v})} />
      <SectionTitle>{hr.countLabel(list.length, 'person').replace('persons', 'people')}</SectionTitle>
      <Card variant="outlined"><List>{list.map((p) => <ListItem key={p.id} headline={p.name} supporting={`${p.role} · ${p.dept}`} leading={<Face name={p.name} />} trailing={<Txt t="labelMedium" c={p.status === 'Invited' ? 'tertiary' : 'onSurfaceVariant'}>{p.status}</Txt>} />)}</List></Card>
      <Card variant="outlined" style={{padding: 16, gap: 12}}>
        <Txt t="titleMedium" role="header">Invite a teammate</Txt>
        <TextField variant="outlined" label="Full name" value={f.name} required error={tried && !!errors.name} errorText={errors.name} onChangeText={(t) => setF({...f, name: t})} />
        <TextField variant="outlined" label="Work email" value={f.email} required keyboardType="email-address" error={tried && !!errors.email} errorText={errors.email} onChangeText={(t) => setF({...f, email: t})} />
        <Select label="Team to join" value={f.dept} placeholder="Choose a team" error={tried && !!errors.dept} errorText={errors.dept} options={DEPTS.map((d) => ({label: d, value: d}))} onChange={(v) => setF({...f, dept: v})} />
        <PasswordField label="Temporary password" mode="new" value={f.pw} rules={hr.passwordRules} required error={tried && !!errors.pw} errorText={errors.pw} onChangeText={(v) => setF({...f, pw: v})} />
        <View style={{flexDirection: 'row'}}><Button variant="filled" size="m" onPress={invite}>Send invite</Button></View>
      </Card>
    </ScreenScroll>
  );
}

export function Analytics() {
  const [s] = useAppState<HrState, HrState>();
  const hired = s.candidates.filter((c) => c.stage === 'hired');
  const groups = DEPTS.map((d) => ({label: d, data: [...HISTORY[d], ...hired.filter((c) => jobOf(c.jobId).dept === d).map((c) => -c.applied)]}));
  const all = groups.flatMap((g) => g.data);
  const counts = hr.stageCounts(s.candidates) as Record<Stage, number>;
  const active = s.candidates.filter((c) => c.stage !== 'hired' && c.stage !== 'rejected');
  const rated = s.candidates.filter((c) => hr.score(c.ratings) > 0 && c.stage !== 'rejected');
  const avg = (k: 'skills' | 'communication' | 'culture') => {
    const v = rated.map((c) => c.ratings[k]).filter(Boolean);
    return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : 0;
  };
  const events = [
    ...JOBS.map((j) => ({label: `Opened: ${j.title}`, at: j.opened, kind: 'milestone' as const})),
    ...s.interviews.map((i) => ({label: `Interview ${hr.formatMinutes(i.start)}`, at: i.day, kind: 'note' as const})),
  ];
  return (
    <ScreenScroll maxWidth={800}>
      <Txt t="labelSmall" c="onSurfaceVariant">Demo data: invented history.</Txt>
      <Grid minItem={150}>
        <Stat label="In process" value={String(active.length)} hint={hr.countLabel(JOBS.length, 'open role')} />
        <Stat label="Median time to hire" value={`${hr.median(all)} days`} />
        <Stat label="Offers accepted" value={`${hr.offerRate(counts.hired, counts.hired + counts.offer)}%`} hint={`${counts.hired} of ${counts.hired + counts.offer}`} />
      </Grid>
      <SectionTitle>Time to hire by team (days)</SectionTitle>
      <ViolinChart title="Time to hire by team" groups={groups} height={220} />
      <SectionTitle>Candidates by stage</SectionTitle>
      <BarChart title="Candidates by stage" orientation="horizontal" height={220} labels={(['applied', 'screen', 'interview', 'offer', 'hired', 'rejected'] as Stage[]).map((k) => STAGE_LABEL[k])}
        series={[{label: 'Candidates', data: (['applied', 'screen', 'interview', 'offer', 'hired', 'rejected'] as Stage[]).map((k) => counts[k])}]} />
      <SectionTitle>Average scorecard</SectionTitle>
      <View style={{alignItems: 'center'}}><RadarChart title="Average scorecard" axes={['Skills', 'Communication', 'Culture']} max={5} size={240} series={[{label: 'Average', data: [avg('skills'), avg('communication'), avg('culture')]}]} /></View>
      <SectionTitle>Roles opened and interviews (days from today)</SectionTitle>
      <TimelineChart title="Hiring timeline" events={events} min={-45} max={7} height={200} ticks={[{label: '-45', at: -45}, {label: '-30', at: -30}, {label: '-15', at: -15}, {label: 'Today', at: 0}, {label: '+7', at: 7}]} />
    </ScreenScroll>
  );
}
