import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {Select} from '../../../components/forms/Select';
import {TextField} from '../../../components/forms/TextField';
import {ChipInput} from '../../../components/forms/ChipInput';
import {Rating} from '../../../components/forms/Rating';
import {FileUpload} from '../../../components/forms/FileUpload';
import {EmptyState} from '../../../components/collections/EmptyState';
import {List, ListItem} from '../../../components/collections/List';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, countLabel} from '../../_shared';
import {Txt, Face, Row} from '../kit';
import {hr, JOBS, STAGE_LABEL, jobOf, type Candidate, type HrState} from '../data';

export function Candidates() {
  const nav = useAppNav();
  const [s, set] = useAppState<HrState, HrState>();
  const rows = s.candidates
    .filter((c) => (!s.fJob || c.jobId === s.fJob) && hr.score(c.ratings) >= s.fMin && s.fSkills.every((k) => c.skills.some((x) => x.toLowerCase() === k.toLowerCase())))
    .sort((a, b) => hr.score(b.ratings) - hr.score(a.ratings) || a.name.localeCompare(b.name));
  return (
    <ScreenScroll maxWidth={800}>
      <Txt t="labelSmall" c="onSurfaceVariant">Demo data: invented candidates and salaries.</Txt>
      <Select label="Role" value={s.fJob} placeholder="All roles" options={[{label: 'All roles', value: ''}, ...JOBS.map((j) => ({label: j.title, value: j.id}))]} onChange={(v) => set({fJob: v})} />
      <ChipInput label="Required skills" value={s.fSkills} placeholder="Type a skill and press Enter" supporting="Candidates must have every skill listed" onChange={(v) => set({fSkills: v})} />
      <Row gap={12}>
        <Txt t="labelLarge">Minimum score</Txt>
        <Rating label="Minimum score" value={s.fMin} onChange={(v) => set({fMin: v === s.fMin ? 0 : v})} />
        <Txt c="onSurfaceVariant">{s.fMin ? `${s.fMin} and up` : 'Any'}</Txt>
      </Row>
      <SectionTitle>{countLabel(rows.length, 'candidate')}</SectionTitle>
      {rows.length === 0 ? (
        <EmptyState compact variant="noResults" headline="No candidates match" body="Remove a skill or lower the minimum score."
          action={{label: 'Clear filters', onPress: () => set({fJob: '', fSkills: [], fMin: 0})}} />
      ) : (
        <Card variant="outlined">
          <List>
            {rows.map((c) => {
              const sc = hr.score(c.ratings);
              return (
                <ListItem key={c.id} headline={c.name} leading={<Face name={c.name} />}
                  supporting={`${jobOf(c.jobId).title} · ${STAGE_LABEL[c.stage]}`}
                  trailing={<Txt t="labelLarge">{sc ? `${sc} of 5` : 'Not rated'}</Txt>}
                  onPress={() => nav.push({screen: 'candidate', params: {id: c.id}, title: c.name})} />
              );
            })}
          </List>
        </Card>
      )}
    </ScreenScroll>
  );
}

export function NewCandidate() {
  const nav = useAppNav();
  const [, set] = useAppState<HrState, HrState>();
  const [f, setF] = React.useState({name: '', email: '', jobId: '', expected: '', resume: ''});
  const [tried, setTried] = React.useState(false);
  const e = hr.validateCandidate(f);
  const salary = f.expected === '' ? 0 : (hr.parseSalary(f.expected) as number);
  const salaryErr = f.expected !== '' && Number.isNaN(salary) ? 'Enter a salary between 1 and 10,000,000' : '';
  const save = () => {
    setTried(true);
    if (Object.keys(e).length || salaryErr) return;
    set((st: HrState) => {
      const n = st.seq.cand + 1;
      const job = jobOf(f.jobId);
      const c: Candidate = {id: `c${n}`, name: f.name.trim(), email: f.email.trim(), jobId: f.jobId, stage: 'applied', skills: [], expected: salary || job.range[0], applied: 0,
        ratings: {skills: 0, communication: 0, culture: 0}, resume: f.resume || null, offer: null};
      return {candidates: [c, ...st.candidates], seq: {...st.seq, cand: n}};
    });
    nav.back();
  };
  return (
    <ScreenScroll maxWidth={560}>
      <TextField variant="outlined" label="Full name" value={f.name} required error={tried && !!e.name} errorText={e.name} onChangeText={(t) => setF({...f, name: t})} />
      <TextField variant="outlined" label="Email" value={f.email} required keyboardType="email-address" error={tried && !!e.email} errorText={e.email} onChangeText={(t) => setF({...f, email: t})} />
      <Select label="Role" value={f.jobId} placeholder="Choose a role" error={tried && !!e.jobId} errorText={e.jobId} options={JOBS.map((j) => ({label: j.title, value: j.id}))} onChange={(v) => setF({...f, jobId: v})} />
      <TextField variant="outlined" label="Expected salary" prefix="$" value={f.expected} keyboardType="decimal-pad" error={tried && !!salaryErr} errorText={salaryErr} onChangeText={(t) => setF({...f, expected: t})} />
      <FileUpload label="Resume" accept="PDF" files={f.resume ? [{key: 'r', name: f.resume, size: 120000, status: 'done'}] : []}
        onPick={() => setF({...f, resume: `${f.name.trim().split(' ').pop() || 'candidate'}-resume.pdf`})} onRemove={() => setF({...f, resume: ''})} />
      <View style={{gap: 8}}>
        <Button variant="filled" size="m" onPress={save}>Add candidate</Button>
        <Button variant="text" size="m" onPress={nav.back}>Cancel</Button>
      </View>
    </ScreenScroll>
  );
}
