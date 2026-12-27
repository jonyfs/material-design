import {expect} from 'storybook/test';

type Side = 'top' | 'bottom' | 'left' | 'right';
type Slop = Record<Side, number>;
type Fiber = {memoizedProps?: Record<string, unknown> | null; return?: Fiber | null};

/** The `hitSlop` the component gave its Pressable. react-native-web drops the prop before the DOM, so it is read from
 * the nearest React fiber above the control that carries it. This is the value a device would use. */
export function hitSlopOf(control: HTMLElement): unknown {
  const key = Object.keys(control).find((k) => k.startsWith('__reactFiber$'));
  let f = key ? (control as unknown as Record<string, Fiber>)[key] : null;
  for (; f; f = f.return ?? null) {
    if (f.memoizedProps && 'hitSlop' in f.memoizedProps) return f.memoizedProps.hitSlop;
  }
  throw new Error('no hitSlop prop above the control');
}

/**
 * The device target and the web target are the same size: the Pressable's `hitSlop` equals how far the web
 * `TouchTarget` is drawn past the control's edges, on every side (#353). It proves the two values agree; it does not
 * exercise a device.
 */
export async function expectDeviceSlopMatchesWeb(control: HTMLElement): Promise<Slop> {
  const slop = hitSlopOf(control) as Slop | undefined;
  const target = control.querySelector('[data-md-touch-target]');
  const a = control.getBoundingClientRect();
  const b = target ? target.getBoundingClientRect() : a;
  const web: Slop = {top: a.top - b.top, bottom: b.bottom - a.bottom, left: a.left - b.left, right: b.right - a.right};
  for (const side of ['top', 'bottom', 'left', 'right'] as const) {
    await expect(Math.abs((slop?.[side] ?? 0) - web[side]), `${side}: hitSlop ${slop?.[side] ?? 0}, web ${web[side]}`).toBeLessThan(0.5);
  }
  return web;
}
