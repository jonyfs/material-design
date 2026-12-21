/**
 * Which open surface a back press belongs to: the platform-free part of `useDismissOnBack`, so it runs under
 * `node --test`.
 *
 * React Native calls `hardwareBackPress` handlers newest registration first. Registration order is not opening order:
 * React runs a child's effects before its parent's, so a detail and the dialog inside it that open in one commit
 * register the wrong way round. Each surface therefore takes a number when it opens (a parent renders first, so it
 * gets the lower one) and every handler asks this stack, which answers for the highest.
 */
export interface DismissEntry {
  /** From `nextOrder()`, taken when the surface opens. */
  order: number;
  /** The surface's current dismiss callback, read at press time. */
  dismiss: () => (() => void) | undefined;
}

export function createDismissStack() {
  const entries = new Set<DismissEntry>();
  let last = 0;
  return {
    nextOrder: () => ++last,
    add(entry: DismissEntry): () => void {
      entries.add(entry);
      return () => {
        entries.delete(entry);
      };
    },
    /**
     * Dismisses the topmost surface and only that one. Returns whether the press was used. A topmost surface with no
     * callback cannot be dismissed: it shields the ones under it and the press is left to the app or the system.
     */
    handleBack(): boolean {
      let top: DismissEntry | undefined;
      for (const e of entries) if (!top || e.order > top.order) top = e;
      const dismiss = top?.dismiss();
      if (!dismiss) return false;
      dismiss();
      return true;
    },
  };
}
