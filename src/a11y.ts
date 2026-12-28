/**
 * Accessibility hooks that React Native does not provide. Ported from the original preview seam.
 *
 * The DOM-based hooks (`useModalFocus`, `useParentBackground`, `useRovingFocus`) only act on the web
 * (react-native-web); on device they are inert, because the platform's own Modal and focus system
 * already do this work.
 */
import React from 'react';
import {AccessibilityInfo, I18nManager} from 'react-native';
import {createReducedStore} from './reducedMotion';
import {useTheme} from './theme/ThemeContext';
import {isRtlElement} from './rtl';
import {opaqueColor, pickParentBackground, focusLeftGroup, rovingStop} from './a11y-core.js';

type AnyRef = {current: any};

/** The slice of a DOM keyboard event the roving hook reads. */
export type RovingKeyEvent = {key: string; preventDefault: () => void};

const reducedStore = createReducedStore(
  () => (typeof window !== 'undefined' ? window : undefined),
  () => (globalThis as any).__mdReducedMotion,
  () => AccessibilityInfo,
);
/** What a server render and the hydration of its HTML use: the server cannot know the preference. */
const unknownOnServer = () => false;

/** Reduced motion, read once per animation start. `globalThis.__mdReducedMotion` forces it either way. */
export function prefersReducedMotion(): boolean {
  return reducedStore.getSnapshot();
}

/**
 * The same preference as live state: `matchMedia` on the web, `AccessibilityInfo` on device. Every
 * component that animates reads it here, never from `window.matchMedia` directly.
 *
 * Server rendering and hydration see `false`, so the markup matches; React then renders again with the real value.
 * Mount effects run once before that second render, so an effect that starts motion must undo it in its cleanup or
 * in its reduced branch. A client-only mount has the real value from its first render on the web.
 *
 * Accepted limits: on device the first mount before `AccessibilityInfo` answers sees `false`, and CSS in server HTML
 * cannot see a preference React has not read, or one forced with `__mdReducedMotion`.
 */
export function useReducedMotion(): boolean {
  return React.useSyncExternalStore(reducedStore.subscribe, reducedStore.getSnapshot, unknownOnServer);
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/* Surfaces that have closed but still animate out, and where their focus went back to. */
const leavingSurfaces = new WeakMap<HTMLElement, HTMLElement>();

/**
 * Where focus belongs when a surface opens with `el` focused. A menu item that closes its menu and opens a dialog in one
 * press is still focused then (React puts focus back on it after the commit), but it goes away with its menu, so the
 * dialog must hand focus to the control that opened the menu. AppShell asks the same for a detail pushed from a menu.
 */
export function returnTarget(el: HTMLElement | null): HTMLElement | null {
  const seen = new Set<HTMLElement>(); // two surfaces can each have opened from the other
  let target = el;
  let n = el;
  while (n) {
    const prev = seen.has(n) ? undefined : leavingSurfaces.get(n);
    seen.add(n);
    if (prev) target = prev;
    n = prev ?? n.parentElement;
  }
  return target;
}

/** Still on screen, and not in a surface or screen on its way out. */
const canHoldFocus = (el: HTMLElement) => el.isConnected && el.getClientRects().length > 0 && !el.closest('[inert],[aria-hidden="true"]');

type ModalFocusOptions = {
  ref?: AnyRef;
  onDismiss?: (() => void) | undefined;
  initialFocusRef?: AnyRef | undefined;
  trap?: boolean;
  restoreFocus?: boolean;
  /** Whether the surface is still in the tree. An overlay that animates out passes `useOverlayMotion`'s `mounted`. */
  mounted?: boolean;
};

/**
 * Modal focus for an overlay (Dialog, sheets, Menu, Select): moves focus in on open, keeps Tab inside,
 * closes on Escape and gives focus back to whatever had it before. A layout effect on purpose: focus
 * must be inside the overlay in the same commit that puts it on screen.
 */
export function useModalFocus(
  open: boolean,
  {ref, onDismiss, initialFocusRef, trap = true, restoreFocus = true, mounted = open}: ModalFocusOptions = {},
): void {
  const dismiss = React.useRef(onDismiss);
  dismiss.current = onDismiss;
  const session = React.useRef(0);
  const pending = React.useRef<{prev: HTMLElement; node: HTMLElement; mine: number; at: HTMLElement | null} | null>(null);
  React.useLayoutEffect(() => {
    const mine = ++session.current; // a later open or close makes an earlier hand-back stale
    if (!open || typeof document === 'undefined') return undefined;
    const node: HTMLElement | null | undefined = ref && ref.current;
    if (!node || typeof node.querySelectorAll !== 'function') return undefined;
    leavingSurfaces.delete(node); // opened again while it was leaving
    const prev = returnTarget(document.activeElement as HTMLElement | null);
    /* A trapping surface is a programmatic focus target: a click on its own text then focuses the surface instead
       of dropping focus to the page body, where Tab would leave the modal and Escape would reach nobody (#227). */
    /* Only an attribute this effect added is removed in its cleanup: a caller's own tabindex stays (#338). */
    let addedTabIndex = false;
    const makeFocusable = () => {
      if (node.hasAttribute('tabindex')) return;
      node.setAttribute('tabindex', '-1');
      addedTabIndex = true;
    };
    if (trap) makeFocusable();
    const list = () =>
      (Array.from(node.querySelectorAll(FOCUSABLE)) as HTMLElement[]).filter(
        (el) => el.getClientRects().length && !el.closest('[aria-hidden="true"]'),
      );
    if (!node.contains(document.activeElement)) {
      const first = (initialFocusRef && initialFocusRef.current) || list()[0];
      if (first) first.focus({preventScroll: true});
      else {
        makeFocusable();
        node.focus({preventScroll: true});
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismiss.current) {
        e.stopPropagation();
        e.preventDefault();
        dismiss.current();
        return;
      }
      /* A modal rendered inside this one's DOM (not portaled) already handled the Tab: acting on it again would
         move focus a second time, out of the inner surface (#338). */
      if (e.key !== 'Tab' || !trap || e.defaultPrevented) return;
      const f = list();
      if (!f.length) {
        e.preventDefault();
        return;
      }
      const a = f[0]!;
      const z = f[f.length - 1]!;
      /* Focus on the surface itself (a click on its text): the browser's next stop backwards is outside it. */
      if (document.activeElement === node) {
        e.preventDefault();
        (e.shiftKey ? z : a).focus();
      } else if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    };
    node.addEventListener('keydown', onKey);
    return () => {
      node.removeEventListener('keydown', onKey);
      if (restoreFocus && prev && typeof prev.focus === 'function' && document.contains(prev)) {
        prev.focus({preventScroll: true});
        /* An overlay that animates out stays mounted after `open` goes false, and the commit that closed it
           can put focus back on the exiting surface; when that surface finally unmounts focus falls to the
           body. So remember where focus belongs: the effects below hand it back once after the close commit
           and once when the surface is gone (`mounted` false), and only while focus is lost (body) or still
           inside the leaving node: never taken from a control the user moved to. No timer. */
        const p = {prev, node, mine, at: null as HTMLElement | null};
        pending.current = p;
        /* Where focus went last. `activeElement` cannot tell at the end: it is the body for a moment while the browser
           moves focus for a Tab, and also when the element that had focus is gone. */
        const onFocusIn = (e: FocusEvent) => {
          if (pending.current === p) p.at = e.target as HTMLElement;
          else document.removeEventListener('focusin', onFocusIn, true);
        };
        document.addEventListener('focusin', onFocusIn, true);
        if (!node.contains(prev)) leavingSurfaces.set(node, prev);
      }
      /* After the hand-back: removing the attribute from a focused node would drop focus to the body. */
      if (addedTabIndex) node.removeAttribute('tabindex');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // Unmounted while it was leaving: the focus listener above ends with it.
  React.useLayoutEffect(() => () => { pending.current = null; }, []);
  const giveBack = () => {
    const p = pending.current;
    if (!p) return;
    if (session.current !== p.mine + 1 || !document.contains(p.prev)) {
      pending.current = null;
      return;
    }
    const a = document.activeElement;
    if (a && a !== document.body && !p.node.contains(a)) return;
    /* On the body between two controls of a dialog that the menu's item opened: not ours to give back any more. A scrim,
       or a surface below that closed in the same press, had focus only until it left. */
    if ((!a || a === document.body) && p.at && p.at !== p.prev && !p.node.contains(p.at) && canHoldFocus(p.at)) return;
    p.prev.focus({preventScroll: true});
  };
  // In the close commit, before a surface that opens in it (rendered later) looks where focus was.
  React.useLayoutEffect(() => {
    if (!open && typeof document !== 'undefined') giveBack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // After the close commit: the exiting surface may have taken focus back.
  React.useEffect(() => {
    if (!open && typeof document !== 'undefined') giveBack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // The surface is gone: focus that fell to the body returns to the trigger, then the hand-back is done.
  React.useLayoutEffect(() => {
    if (!open && !mounted && typeof document !== 'undefined') {
      const node = pending.current?.node;
      giveBack();
      if (node) leavingSurfaces.delete(node);
      pending.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mounted]);
}

/**
 * The opaque colour behind an element, for an outlined field's notched label.
 *
 * Always returns a colour. On the web the first opaque ancestor background is read after layout. When
 * there is none (every ancestor is transparent), when the hook is `enabled={false}`, on device (there is
 * no DOM to read) and outside any provider, it returns `fallback`, and without one the theme's `surface`
 * colour. Outside a `ThemeProvider` that is the baseline light surface, because `useTheme()` falls back
 * to the baseline scheme.
 */
export function useParentBackground(ref: AnyRef, enabled: boolean, fallback?: string): string {
  const {colors} = useTheme();
  const [bg, setBg] = React.useState<string | null>(null);
  React.useLayoutEffect(() => {
    if (!enabled || typeof window === 'undefined' || !ref.current || !ref.current.parentElement) return;
    for (let el: HTMLElement | null = ref.current.parentElement; el; el = el.parentElement) {
      const c = opaqueColor(getComputedStyle(el).backgroundColor);
      if (!c) continue;
      if (c !== bg) setBg(c);
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, fallback]);
  return pickParentBackground(bg, fallback, colors.surface);
}

type RovingOptions = {
  active?: number;
  orientation?: 'horizontal' | 'vertical' | 'both';
  loop?: boolean;
  columns?: number;
  onMove?: (index: number) => void;
  isDisabled?: (index: number) => boolean;
  /** Move the focus without scrolling anything; the caller brings the item into view in `onMove`. */
  preventScroll?: boolean;
};

/**
 * Roving tabindex for a composite widget (tabs, segments, menu items, a day grid): one tab stop for
 * the set, arrows move inside it (mirrored under RTL), Home/End jump to the ends. `columns` turns
 * up/down into plus or minus `columns` for a grid. Returns `itemProps(i)` to spread on each item.
 */
export function useRovingFocus(
  count: number,
  {active = 0, orientation = 'horizontal', loop = true, columns = 0, onMove, isDisabled, preventScroll}: RovingOptions = {},
) {
  const refs = React.useRef<any[]>([]);
  const [focusIdx, setFocusIdx] = React.useState(-1);
  const current = rovingStop(focusIdx, active, count, isDisabled);
  const focusItem = (i: number) => refs.current[i]?.focus?.(preventScroll ? {preventScroll: true} : undefined);
  const go = (from: number, d: number) => {
    let i = from;
    for (let n = 0; n < count; n++) {
      i += d;
      if (loop) i = (i + count) % count;
      else if (i < 0 || i >= count) return;
      if (!isDisabled || !isDisabled(i)) break;
    }
    /* Every item is disabled (the arrows can still be pressed on one that became so): nowhere to go. */
    if (isDisabled?.(i)) return;
    setFocusIdx(i);
    focusItem(i);
    onMove?.(i);
  };
  /* `any` on purpose: on the web the handler receives the DOM KeyboardEvent (`e.key`), while React Native's
     typings describe `onKeyDown` with a different event shape. See RovingKeyEvent for what is read. */
  const keyDown = (i: number) => (e: any) => {
    const rtl = isRtlElement(e.currentTarget, I18nManager.isRTL);
    const h = orientation !== 'vertical';
    const v = orientation !== 'horizontal' || columns > 0;
    let d = 0;
    if (h && e.key === 'ArrowRight') d = rtl ? -1 : 1;
    else if (h && e.key === 'ArrowLeft') d = rtl ? 1 : -1;
    else if (v && e.key === 'ArrowDown') d = columns || 1;
    else if (v && e.key === 'ArrowUp') d = -(columns || 1);
    else if (e.key === 'Home') {
      e.preventDefault();
      go(-1, 1);
      return;
    } else if (e.key === 'End') {
      e.preventDefault();
      go(count, -1);
      return;
    }
    if (!d) return;
    e.preventDefault();
    if (Math.abs(d) > 1) {
      const t = i + d;
      if (t >= 0 && t < count) {
        setFocusIdx(t);
        focusItem(t);
        onMove?.(t);
      }
      return;
    }
    go(i, d);
  };
  return (i: number) => ({
    tabIndex: i === current ? (0 as const) : (-1 as const),
    ref: (el: any) => {
      refs.current[i] = el;
    },
    onKeyDown: keyDown(i),
    onFocus: () => setFocusIdx(i),
    /* Once focus leaves the group, forget the last focused item, so Tab comes back to `active` (the checked
       radio, the current tab) and not to wherever focus was before the selection changed (#206). */
    onBlur: (e: any) => {
      if (focusLeftGroup(e?.relatedTarget ?? e?.nativeEvent?.relatedTarget, refs.current)) setFocusIdx(-1);
    },
  });
}
