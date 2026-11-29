import React from 'react';
import {View} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../../components/core/Icon';
import {MaterialShape} from '../../components/expressive/MaterialShape';
import {Switch} from '../../components/forms/Switch';
import {useAppState} from '../_shared';
import {DEVICE_BY_ID, isOn, type S, type Dev} from './data';

export {Deco, Panel} from '../energy/ui';

/** Icon on a Material shape. Decorative: hidden from assistive tech. */
export function ShapeIcon({icon, shape = 'cookie4', size = 48}: {icon: string; shape?: string; size?: number}) {
  const {colors} = useTheme();
  return (
    <View {...({'aria-hidden': true} as object)} importantForAccessibility="no-hide-descendants" style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}>
      <MaterialShape name={shape} size={size} color={colors.primaryContainer} style={{position: 'absolute'}} />
      <Icon name={icon} color={colors.onPrimaryContainer} />
    </View>
  );
}

/** Returns a setter that patches one device in the shared store. */
export function useDeviceSetter() {
  const [, set, store] = useAppState<S, S['scene']>((s) => s.scene);
  return (id: string, patch: Partial<Dev>) => {
    const cur = store.getState();
    set({devices: {...cur.devices, [id]: {...cur.devices[id], ...patch}}, prev: null, scene: null});
  };
}

export function PowerSwitch({id}: {id: string}) {
  const [d] = useAppState<S, Dev>((s) => s.devices[id]);
  const setDev = useDeviceSetter();
  const meta = DEVICE_BY_ID[id];
  return <Switch value={isOn(meta.kind, d)} accessibilityLabel={`${meta.name}`} onValueChange={(v) => setDev(id, meta.kind === 'lock' ? {locked: v} : {on: v})} />;
}
