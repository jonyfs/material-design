import React from 'react';
import {Icon} from '../../components/core/Icon';
import {IconButton} from '../../components/buttons/IconButton';
import {useAppState} from '../_shared';
import {Toast} from './kit';
import {listingOf, type HomesState} from './data';

type Set = ReturnType<typeof useAppState<HomesState, HomesState>>[1];

/** Save or unsave a home. Removing records the Undo of `scope` (the screen that did it). */
export function toggleSave(set: Set, id: string, scope: string) {
  set((s: HomesState) => {
    const index = s.saved.indexOf(id);
    if (index < 0) return {saved: [...s.saved, id]};
    return {saved: s.saved.filter((x) => x !== id), compare: s.compare.filter((x) => x !== id), seq: {...s.seq, undo: s.seq.undo + 1}, saveUndo: {id, index, n: s.seq.undo + 1, scope}};
  });
}

export function SaveButton({id, scope}: {id: string; scope: string}) {
  const [s, set] = useAppState<HomesState, HomesState>();
  const on = s.saved.includes(id);
  const name = listingOf(id)?.title ?? 'home';
  return <IconButton icon={<Icon name={on ? 'favorite' : 'favorite_border'} />} accessibilityLabel={on ? `Remove ${name} from saved` : `Save ${name}`} onPress={() => toggleSave(set, id, scope)} />;
}

export function SaveToast({scope, bottom = 16}: {scope: string; bottom?: number}) {
  const [s, set] = useAppState<HomesState, HomesState>();
  const u = s.saveUndo && s.saveUndo.scope === scope ? s.saveUndo : null;
  const already = u ? s.saved.includes(u.id) : false;
  const undo = () => set((st: HomesState) => {
    const k = st.saveUndo;
    if (!k || st.saved.includes(k.id)) return {saveUndo: null};
    const saved = [...st.saved];
    saved.splice(Math.min(k.index, saved.length), 0, k.id);
    return {saved, saveUndo: null};
  });
  return <Toast bottom={bottom} text={u ? (already ? `${listingOf(u.id)?.title} is saved again` : `Removed ${listingOf(u.id)?.title} from saved`) : null} onUndo={u && !already ? undo : undefined} onDismiss={() => set({saveUndo: null})} />;
}
