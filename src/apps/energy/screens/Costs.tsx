import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Banner} from '../../../components/collections/Banner';
import {LinearProgress} from '../../../components/collections/LinearProgress';
import {List, ListItem} from '../../../components/collections/List';
import {Card} from '../../../components/core/Card';
import {Select} from '../../../components/forms/Select';
import {TextField} from '../../../components/forms/TextField';
import {DatePicker} from '../../../components/expressive/DatePicker';
import {ScreenScroll, useAppState, countLabel, fixtures as f} from '../../_shared';
import {L, useEnergy, type S} from '../data';
import {Panel} from '../../_shared';

export function Costs() {
  const {colors, typescale} = useTheme();
  const e = useEnergy();
  const [s, set] = useAppState<S>();
  const state = L.budgetState(e.monthSpent, s.budget);
  const invalid = L.parseBudget(s.budgetText) === null;
  // An empty date (a partly typed one) is no date: nothing that depends on it is worked out.
  const left = s.billDate ? L.daysLeft(s.billDate) : null;
  const bands = [{k: 'Off-peak, 22:00 to 06:00', h: [22, 23, 0, 1, 2, 3, 4, 5]}, {k: 'Standard, 06:00 to 17:00 and 21:00 to 22:00', h: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 21]}, {k: 'Peak, 17:00 to 21:00', h: [17, 18, 19, 20]}];
  const forecast = left === null ? null : L.r2(e.monthSpent + e.avgDay * (left + 1) - e.todayCost);
  return (
    <ScreenScroll maxWidth={720}>
      {state === 'over' ? <Banner tone="error" title="Over budget">Month to date is above your {f.money(s.budget)} budget. {s.plan === 'tou' ? 'Raise the budget or move heavy use off the peak.' : 'Raise the budget or use less energy.'}</Banner>
        : state === 'warn' ? <Banner tone="warning" title="Close to your budget">More than 80 percent of the monthly budget is used.</Banner> : null}
      <Panel title="Month to date" summary={forecast === null ? `${f.money(e.monthSpent)} spent. Pick a billing date for a forecast.` : `${f.money(e.monthSpent)} spent, forecast ${f.money(forecast)} by the bill date.`}>
        <LinearProgress value={Math.min(1, e.monthSpent / s.budget)} accessibilityLabel="Monthly budget used" />
      </Panel>
      <Select label="Tariff plan" value={s.plan} options={[{label: 'Time of use', value: 'tou'}, {label: 'Flat rate, $0.20 per kWh', value: 'flat'}]}
        onChange={(v) => set({plan: v as S['plan']})} supporting={`Cost so far today on this plan: ${f.money(e.todayCost)}`} />
      <TextField variant="outlined" label="Monthly budget" value={s.budgetText} keyboardType="decimal-pad" leading={<Text style={{color: colors.onSurfaceVariant}}>$</Text>}
        error={invalid} errorText="Enter a budget above zero" supporting="Applied as you type"
        onChangeText={(t) => { const v = L.parseBudget(t); set(v === null ? {budgetText: t} : {budgetText: t, budget: v}); }} />
      <Panel title="Rates" summary="What one kWh costs in each band.">
        <Card variant="outlined">
          <List>
            {bands.map((b) => <ListItem key={b.k} headline={b.k} trailing={<Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{f.money(L.rateAt(s.plan, b.h[0]))}</Text>} />)}
          </List>
        </Card>
      </Panel>
      <Panel title="Billing date" summary={left === null ? 'Pick a billing date' : `${f.formatDay(new Date(`${s.billDate}T09:00:00Z`))}, ${countLabel(left, 'day')} from today`}>
        <DatePicker value={s.billDate || undefined} month={5} year={2026} locale="en-US" firstDayOfWeek={1} onChange={(sel) => set({billDate: sel.start ?? ''})}
          isDayDisabled={(d) => (d < '2026-06-15' ? 'Date has passed' : null)} />
      </Panel>
    </ScreenScroll>
  );
}
