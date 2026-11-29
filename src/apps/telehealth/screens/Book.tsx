import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Button} from '../../../components/buttons/Button';
import {Chip} from '../../../components/collections/Chip';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Stepper} from '../../../components/navigation/Stepper';
import {ServiceSelect} from '../../../components/forms/ServiceSelect';
import {StaffPicker} from '../../../components/forms/StaffPicker';
import {TimeSlotPicker} from '../../../components/forms/TimeSlotPicker';
import {DatePicker} from '../../../components/expressive/DatePicker';
import {TextField} from '../../../components/forms/TextField';
import {FileUpload, type UploadFile} from '../../../components/forms/FileUpload';
import {SignaturePad} from '../../../components/forms/SignaturePad';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, fixtures as f} from '../../_shared';
import {clinicians, services, logic, isoDay, serviceNames, staffName} from '../data';
import {emptyDraft, type ClinicState} from '../state';
import {KV, Muted, Fit360} from '../ui';

const STEPS = [{label: 'Service'}, {label: 'Clinician'}, {label: 'Time'}, {label: 'Confirm'}];
const isWeekend = (d: string) => [0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay());

export function Book() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<ClinicState>();
  const [tried, setTried] = React.useState(false);
  const [typed, setTyped] = React.useState(false);
  const d = s.draft;
  const setDraft = (p: Partial<typeof d>) => set({draft: {...d, ...p}, submitted: false});
  const staffId = d.staff ?? clinicians[0].id;
  const booked = s.visits.filter((v) => v.staffId === staffId && v.status !== 'cancelled').map((v) => v.start);
  const slots = logic.daySlots(d.day, staffId, booked);
  const errors = logic.validateIntake({reason: d.reason, consent: d.consent});
  const needSig = !d.signature;
  const minutes = logic.visitMinutes(services.filter((x) => d.services.includes(x.id)));
  const canNext = [d.services.length > 0, true, !!d.slot, true][s.step];

  const confirm = () => {
    setTried(true);
    if (errors.reason || errors.consent || needSig || !d.slot) return;
    const id = `v${s.visits.length + 1}`;
    set({
      visits: [...s.visits, {id, start: d.slot, staffId, serviceIds: d.services, reason: d.reason, status: 'scheduled', signed: true, files: d.files.length}],
      draft: emptyDraft(), step: 0, snack: `Visit booked with ${staffName(staffId)}`, undoId: id, submitted: true,
    });
    setTried(false);
  };
  const undo = () => set({visits: s.visits.filter((v) => v.id !== s.undoId), snack: null, undoId: null, submitted: false});
  const pick = () => {
    const n = d.files.length + 1;
    const file: UploadFile = {key: `f${n}`, name: `demo-note-${n}.pdf`, size: 48000 * n, status: 'done'};
    setDraft({files: [...d.files, file]});
  };

  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={640}>
        <Stepper steps={STEPS} active={s.step} onStepPress={(i) => i <= s.step && set({step: i})} />
        {s.step === 0 ? (
          <>
            <SectionTitle>Choose services</SectionTitle>
            <ServiceSelect locale="en-US" services={services} multiple selected={d.services} currency="USD" showTotal onChange={(ids) => setDraft({services: ids})} />
            {d.services.length === 0 ? <Muted>Pick at least one service to continue.</Muted> : null}
          </>
        ) : null}
        {s.step === 1 ? (
          <>
            <SectionTitle>Choose a clinician</SectionTitle>
            <StaffPicker staff={clinicians.map(({id, name, role}) => ({id, name, role}))} selected={d.staff} onSelect={(id) => setDraft({staff: id, slot: undefined})} />
          </>
        ) : null}
        {s.step === 2 ? (
          <>
            <SectionTitle>Pick a day</SectionTitle>
            <Fit360><DatePicker locale="en-US" value={d.day} month={5} year={2026} isDayDisabled={(x) => x < isoDay(1) || isWeekend(x)} onChange={(sel) => sel.start && setDraft({day: sel.start, slot: undefined})} /></Fit360>
            <SectionTitle>Pick a time</SectionTitle>
            <TimeSlotPicker locale="en-US" slots={slots} selected={d.slot} timeZone="UTC" onSelect={(slot) => setDraft({slot})} />
          </>
        ) : null}
        {s.step === 3 ? (
          <>
            <SectionTitle>Review and confirm</SectionTitle>
            <View>
              <KV k="Services" v={serviceNames(d.services).join(', ')} />
              <KV k="Clinician" v={staffName(staffId)} />
              <KV k="When" v={d.slot ? `${f.formatDay(new Date(d.slot))}, ${f.formatTime(new Date(d.slot))} UTC` : 'No time chosen'} />
              <KV k="Length" v={`${minutes} min`} />
            </View>
            <TextField variant="outlined" label="Reason for the visit" value={d.reason} multiline numberOfLines={3} required
              error={tried && !!errors.reason} errorText={errors.reason} supporting="Demo only. Do not enter real health details." onChangeText={(t) => setDraft({reason: t})} />
            <FileUpload files={d.files} label="Attach documents" accept="PDF or PNG" maxSizeMB={5} multiple onPick={pick} onRemove={(k) => setDraft({files: d.files.filter((x) => x.key !== k)})} />
            {typed ? (
              <>
                <TextField variant="outlined" label="Type your full name to sign" value={d.signature.replace('typed:', '')} autoComplete="off"
                  onChangeText={(t) => setDraft({signature: t.trim() ? `typed:${t}` : ''})} />
                <Button variant="text" size="m" onPress={() => { setTyped(false); setDraft({signature: ''}); }}>Draw instead</Button>
              </>
            ) : (
              <SignaturePad label="Sign to consent to the demo visit" onChange={(p) => setDraft({signature: p})} onTypeInstead={() => { setTyped(true); setDraft({signature: ''}); }} />
            )}
            {tried && needSig ? <Text style={[typescale.bodySmall, {color: colors.error}]}>Sign above to continue</Text> : null}
            <Chip variant="filter" label="I accept the demo terms" icon={d.consent ? 'check' : undefined} selected={d.consent} onPress={() => setDraft({consent: !d.consent})} />
            {tried && errors.consent ? <Text style={[typescale.bodySmall, {color: colors.error}]}>{errors.consent}</Text> : null}
          </>
        ) : null}
        <View style={{flexDirection: 'row', gap: 8, justifyContent: 'space-between'}}>
          <Button variant="outlined" size="m" disabled={s.step === 0} onPress={() => set({step: s.step - 1})}>Back</Button>
          {s.step < 3 ? (
            <Button variant="filled" size="m" disabled={!canNext} onPress={() => set({step: s.step + 1})}>Next</Button>
          ) : (
            <Button variant="filled" size="m" onPress={confirm}>Confirm visit</Button>
          )}
        </View>
        <Snackbar inline open={s.submitted && !!s.snack} action={{label: 'Undo', onPress: undo}} onDismiss={() => set({submitted: false})}>{s.snack ?? ''}</Snackbar>
        {s.submitted ? <Button variant="text" size="m" onPress={() => nav.select('visits')}>View my visits</Button> : null}
      </ScreenScroll>
    </View>
  );
}
