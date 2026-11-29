import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {Banner} from '../../../components/collections/Banner';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Select} from '../../../components/forms/Select';
import {DatePicker} from '../../../components/expressive/DatePicker';
import {TimePicker} from '../../../components/expressive/TimePicker';
import {TimeSlotPicker} from '../../../components/forms/TimeSlotPicker';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, fixtures as f} from '../../_shared';
import {fmtH, isoAt, logic, today} from '../data';
import type {DeskState} from '../state';
import {Fit360, KV, Muted} from '../ui';

const toDec = (v: {hour: number; minute: number; period: string}) => (v.hour % 12) + (v.period === 'PM' ? 12 : 0) + (v.minute >= 30 ? 0.5 : 0);
const toPicker = (h: number) => ({hour: Math.floor(h) % 12 || 12, minute: h % 1 ? 30 : 0, period: (h < 12 ? 'AM' : 'PM') as 'AM' | 'PM'});

export function Book() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<DeskState>();
  const b = s.book;
  const space = s.spaces.find((x) => x.id === b.space) ?? s.spaces[0];
  const win = logic.openOn(s.hours, b.day);
  const setBook = (p: Partial<typeof b>) => set({book: {...b, ...p, error: null}});
  const slots = win ? logic.freeSlots(s.bookings, space.id, b.day, win) : [];
  const price = logic.cost(space, b.start, b.end, s.member);
  const confirm = () => {
    const err = logic.validateBooking(b, win) ?? (logic.isFree(s.bookings, space.id, b.day, b.start, b.end) ? null : 'That time overlaps another booking. Pick a free time.');
    if (err) return set({book: {...b, error: err}});
    const id = `b${s.seq + 1}`;
    set({bookings: [...s.bookings, {id, space: space.id, day: b.day, start: b.start, end: b.end, status: 'active'}], seq: s.seq + 1, undoId: id, snack: `Booked ${space.name}, ${fmtH(b.start)} to ${fmtH(b.end)}`});
  };
  const undo = () => set({bookings: s.bookings.filter((x) => x.id !== s.undoId), undoId: null, snack: null});
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={640}>
        <Select label="Space" value={space.id} options={s.spaces.filter((x) => x.bookable).map((x) => ({label: `${x.name} (${x.type})`, value: x.id}))} onChange={(v) => setBook({space: v})} />
        <SectionTitle>Day</SectionTitle>
        <Fit360>
          <DatePicker locale="en-US" value={b.day} month={5} year={2026} isDayDisabled={(d) => d < today || !logic.openOn(s.hours, d)} onChange={(sel) => sel.start && setBook({day: sel.start})} />
        </Fit360>
        {!win ? <Banner tone="warning" title="Closed that day">Desk Hub is closed on this day. Pick another date.</Banner> : null}
        <SectionTitle>Quick pick, one hour</SectionTitle>
        <TimeSlotPicker locale="en-US" timeZone="UTC" selected={isoAt(b.day, b.start)} slots={win ? Array.from({length: Math.max(0, Math.floor(win.close - win.open))}, (_, i) => ({start: isoAt(b.day, win.open + i), available: slots.includes(win.open + i)})) : []}
          onSelect={(iso) => { const h = Number(iso.slice(11, 13)) + (iso.slice(14, 16) === '30' ? 0.5 : 0); setBook({start: h, end: h + 1}); }} />
        <SectionTitle>Custom time</SectionTitle>
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
          <Button variant={b.picker === 'start' ? 'filled' : 'tonal'} size="m" icon={<Icon name="schedule" />} onPress={() => setBook({picker: b.picker === 'start' ? null : 'start'})}>{`Start ${fmtH(b.start)}`}</Button>
          <Button variant={b.picker === 'end' ? 'filled' : 'tonal'} size="m" icon={<Icon name="schedule" />} onPress={() => setBook({picker: b.picker === 'end' ? null : 'end'})}>{`End ${fmtH(b.end)}`}</Button>
        </View>
        {b.picker ? (
          <Fit360>
            <TimePicker {...toPicker(b.picker === 'start' ? b.start : b.end)} onCancel={() => setBook({picker: null})}
              onConfirm={(v) => setBook({[b.picker as 'start']: toDec(v), picker: null})} />
          </Fit360>
        ) : null}
        <View>
          <KV k="Space" v={space.name} />
          <KV k="Time" v={`${fmtH(b.start)} to ${fmtH(b.end)}`} />
          <KV k="Price" v={`${f.money(price)}${s.member ? ' (member rate)' : ''}`} />
        </View>
        {b.error ? <Text accessibilityLiveRegion="polite" style={[typescale.bodyMedium, {color: colors.error}]}>{b.error}</Text> : null}
        <Button variant="filled" size="m" onPress={confirm}>Confirm booking</Button>
        <Snackbar inline open={!!s.snack} action={s.undoId ? {label: 'Undo', onPress: undo} : {label: 'Dismiss', onPress: () => set({snack: null})}} onDismiss={() => set({snack: null})}>{s.snack ?? ''}</Snackbar>
        {s.snack && s.undoId ? <Button variant="text" size="m" onPress={() => nav.select('mine')}>View my bookings</Button> : null}
      </ScreenScroll>
    </View>
  );
}
