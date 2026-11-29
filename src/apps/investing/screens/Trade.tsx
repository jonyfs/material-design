import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Banner} from '../../../components/collections/Banner';
import {Button} from '../../../components/buttons/Button';
import {Dialog} from '../../../components/collections/Dialog';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Select} from '../../../components/forms/Select';
import {NumberStepper} from '../../../components/forms/NumberStepper';
import {TextField} from '../../../components/forms/TextField';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {ElasticPress} from '../../../components/futurist/ElasticPress';
import {DataReadout} from '../../../components/futurist/DataReadout';
import {ScreenScroll, useAppNav, useAppState} from '../../_shared';
import {WithOverlay} from '../../energy/ui';
import {L, DEMO_NOTE, usd, type S, type Order} from '../data';

export function Trade() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const t = s.trade;
  const inst = L.find(t.code);
  const px = t.type === 'limit' ? Number(t.limit) || 0 : L.price(t.code);
  const est = L.r2(t.qty * px);
  const order = {side: t.side, code: t.code, qty: t.qty, type: t.type, limit: t.limit};
  const upd = (p: Partial<S['trade']>) => set({trade: {...t, ...p}, tradeErrors: [], lastOrder: null});
  const review = () => { const errs = L.validateOrder(order, s); set(errs.length ? {tradeErrors: errs} : {review: true, tradeErrors: []}); };
  const place = () => {
    const o: Order = {id: `o${s.orders.length + 1}`, side: t.side, code: t.code, qty: t.qty, type: t.type, px, status: 'filled'};
    const next = L.applyOrder(s, order);
    set({...next, orders: [o, ...s.orders], review: false, lastOrder: o.id});
  };
  const undo = () => {
    const o = s.orders.find((x) => x.id === s.lastOrder);
    if (!o) return;
    const back = L.revertOrder(s, {...o, limit: String(o.px)}, o.px);
    set({...back, orders: s.orders.map((x) => (x.id === o.id ? {...x, status: 'cancelled'} : x)), lastOrder: null});
  };
  const last = s.orders.find((x) => x.id === s.lastOrder);
  return (
    <WithOverlay overlay={
      <Dialog open={s.review} headline="Confirm simulated order" onDismiss={() => set({review: false})}
        actions={<><Button variant="text" size="m" onPress={() => set({review: false})}>Cancel</Button><Button variant="filled" size="m" onPress={place}>Place simulated order</Button></>}>
        {`${t.side === 'buy' ? 'Buy' : 'Sell'} ${t.qty} of ${inst.code} (${inst.name}) at ${t.type === 'limit' ? `a limit of ${usd(px)}` : `the market price of ${usd(px)}`} for about ${usd(est)}. Demo data, not financial advice. Nothing is traded.`}
      </Dialog>
    }>
    <ScreenScroll maxWidth={560}>
      <Banner tone="warning" title="Simulated orders only">{DEMO_NOTE}</Banner>
      <Select label="Instrument" value={t.code} options={L.INSTRUMENTS.map((i) => ({label: `${i.code} ${i.name}`, value: i.code}))} onChange={(v) => upd({code: v})} supporting={`Last price ${usd(L.price(t.code))}, you hold ${s.holdings[t.code] ?? 0}`} />
      <SegmentedButton accessibilityLabel="Order side" segments={[{key: 'buy', label: 'Buy'}, {key: 'sell', label: 'Sell'}]} selected={[t.side]} onChange={(k) => k[0] && upd({side: k[0] as 'buy' | 'sell'})} />
      <SegmentedButton accessibilityLabel="Order type" segments={[{key: 'market', label: 'Market'}, {key: 'limit', label: 'Limit'}]} selected={[t.type]} onChange={(k) => k[0] && upd({type: k[0] as 'market' | 'limit'})} />
      <NumberStepper label="Quantity" value={t.qty} min={0} max={500} step={1} onChange={(v) => upd({qty: v})} />
      {t.type === 'limit' ? <TextField variant="outlined" label="Limit price" value={t.limit} keyboardType="decimal-pad" leading={<Text style={{color: colors.onSurfaceVariant}}>$</Text>}
        error={s.tradeErrors.length > 0 && !(Number(t.limit) > 0)} errorText="Enter a limit price above zero" onChangeText={(v) => upd({limit: v})} /> : null}
      <DataReadout label="Estimated total" value={usd(est)} size="md" accent="tertiary" />
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`Cash available ${usd(s.cash)}`}</Text>
      {s.tradeErrors.map((e) => <Banner key={e} tone="error">{e}</Banner>)}
      <ElasticPress><Button variant="filled" size="m" onPress={review}>{`Review simulated ${t.side} order`}</Button></ElasticPress>
      <Snackbar inline open={!!last} action={{label: 'Undo', onPress: undo}} onDismiss={() => set({lastOrder: null})}>
        {last ? `Simulated ${last.side} of ${last.qty} ${last.code} filled` : ''}
      </Snackbar>
      <Button variant="text" size="m" onPress={() => nav.select('activity')}>See activity</Button>

    </ScreenScroll>
    </WithOverlay>
  );
}
