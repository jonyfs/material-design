import React from 'react';
import {View} from '../../rn';
import {Snackbar} from '../../components/collections/Snackbar';
import {LinearWavyProgress} from '../../components/expressive/LinearWavyProgress';
import {useAppState} from '../_shared';
import {focusIsLost, focusNode} from '../_shared/focus';
import {tick, stepDownloads, nextInQueue, episodeById, type Download} from './data';

export interface EcState {
  current: string; playing: boolean; position: number; speed: string; loop: boolean;
  played: string[]; queue: string[]; subs: string[]; dl: Record<string, Download>; wifiOnly: boolean;
  libTab: string; query: string; topics: string[]; searching: boolean; toast: string;
  speedMenu: boolean; tipOpen: boolean;
}

type Set = (p: Partial<EcState> | ((s: EcState) => Partial<EcState>)) => void;
/** State changes shared by several screens. Each takes the store setter so it never closes over stale state. */
export const act = {
  play: (set: Set, id: string, title: string) => set((s) => ({current: id, playing: true, position: s.current === id ? s.position : 0, toast: `Playing ${title}`})),
  queue: (set: Set, id: string, title: string) => set((s) => (s.queue.includes(id)
    ? {queue: s.queue.filter((x) => x !== id), toast: `Removed ${title} from queue`}
    : {queue: [...s.queue, id], toast: `Added ${title} to queue`})),
  download: (set: Set, id: string, title: string) => set((s) => {
    if (s.dl[id]) { const {[id]: _gone, ...rest} = s.dl; return {dl: rest, toast: `Removed download of ${title}`}; }
    return {dl: {...s.dl, [id]: {status: 'queued', progress: 0}}, toast: `Downloading ${title}`};
  }),
};

/** Hides a purely decorative node from the accessibility tree. */
export function Deco({children}: {children: React.ReactNode}) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>{children}</View>;
}

/** Runs the player clock and the download simulation once per second while an app screen is mounted. */
export function Ticker() {
  const [, set, store] = useAppState<EcState>();
  React.useEffect(() => {
    const id = setInterval(() => {
      // A hidden tab does not advance the clock, and a second with nothing to do never touches the store.
      if (typeof document !== 'undefined' && document.hidden) return;
      const s = store.getState();
      const patch: Partial<EcState> = {};
      if (s.playing) {
        const ep = episodeById(s.current);
        const t = tick(s.position, ep.seconds, Number(s.speed));
        patch.position = t.position;
        if (t.ended) {
          const next = nextInQueue(s.queue, s.current);
          patch.played = s.played.includes(ep.id) ? s.played : [...s.played, ep.id];
          if (s.loop) patch.position = 0;
          else if (next) { patch.current = next; patch.position = 0; }
          else patch.playing = false;
        }
      }
      if (Object.values(s.dl).some((d) => d.status !== 'done')) patch.dl = stepDownloads(s.dl);
      if (Object.keys(patch).length) set(patch);
    }, 1000);
    return () => clearInterval(id);
  }, [set, store]);
  return null;
}

/** Wraps a section screen so the clock runs whichever section is open. */
export function withTicker(C: React.ComponentType): React.ComponentType {
  return function WithTicker() { return <><Ticker /><C /></>; };
}

export function Toast() {
  const [s, set] = useAppState<EcState>();
  React.useEffect(() => {
    if (!s.toast) return;
    const id = setTimeout(() => set({toast: ''}), 5000);
    return () => clearTimeout(id);
  }, [s.toast, set]);
  return <Snackbar inline open={!!s.toast} onDismiss={() => set({toast: ''})}>{s.toast}</Snackbar>;
}

/**
 * Wavy progress that fills the width of its parent. The shared rn shim does not map `accessibilityValue`, so the
 * value goes out as `aria-*` props (react-native-web and React Native both read them), and the component's own
 * inner progressbar is hidden so the screen reader hears one bar, not two.
 */
export function Wavy({value, label}: {value: number; label: string}) {
  const [w, setW] = React.useState(280);
  const now = Math.round(value * 100);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={now} aria-valuetext={`${now} percent`}
      onLayout={(e) => setW(Math.max(80, Math.floor(e.nativeEvent.layout.width)))} style={{width: '100%'}}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
        <LinearWavyProgress value={value} width={w} />
      </View>
    </View>
  );
}

/**
 * Removing a row removes what had focus. Put `ref` around the rows and their empty state, and call `removing(index)`
 * before the removal: focus then goes to the "More" button of the row now in that place, or to the empty state's action.
 */
export function useFocusAfterRemoval(count: number) {
  const ref = React.useRef<React.ComponentRef<typeof View>>(null);
  const at = React.useRef<number | null>(null);
  React.useEffect(() => {
    const index = at.current;
    at.current = null;
    const box = ref.current as unknown as Element | null;
    if (index === null || !box?.querySelectorAll || !focusIsLost()) return;
    const more = box.querySelectorAll('[aria-label^="More actions for "]');
    focusNode(more[Math.min(index, more.length - 1)] ?? box.querySelector('button, [role="button"]'));
  }, [count]);
  return {ref, removing: (index: number) => { at.current = index; }};
}
