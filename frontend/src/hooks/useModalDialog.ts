import { useEffect, useRef, type RefObject } from 'react';

/**
 * Modal behaviour for full-screen overlays portalled to <body> (#60):
 * focus moves in (to `[data-autofocus]` or the first control), Tab is
 * trapped, Escape closes, the rest of the page is made inert, and focus
 * returns to the opener on close.
 *
 * Keys from layers opened on top of the dialog (Radix alert dialogs portal
 * outside it) are left to those layers. Body children marked
 * `data-modal-keep` (the toast region) stay live.
 */

const FOCUSABLE =
  'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

// Stacked overlays share inert flags, so count holders per element.
const inertHolders = new Map<Element, number>();

function holdInert(el: Element): boolean {
  const held = inertHolders.get(el);
  if (held !== undefined) {
    inertHolders.set(el, held + 1);
    return true;
  }
  if (el.hasAttribute('inert')) return false;
  el.setAttribute('inert', '');
  inertHolders.set(el, 1);
  return true;
}

function releaseInert(el: Element) {
  const held = inertHolders.get(el);
  if (held === undefined) return;
  if (held > 1) {
    inertHolders.set(el, held - 1);
    return;
  }
  inertHolders.delete(el);
  el.removeAttribute('inert');
}

export function useModalDialog(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previous = document.activeElement;

    const held: Element[] = [];
    for (const el of Array.from(document.body.children)) {
      if (el.contains(dialog) || el.hasAttribute('data-modal-keep')) continue;
      if (holdInert(el)) held.push(el);
    }

    (dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog.querySelector<HTMLElement>(FOCUSABLE))?.focus();

    function handleKey(e: KeyboardEvent) {
      if (!dialog || e.defaultPrevented) return;
      const target = e.target;
      if (target instanceof Node && target !== document.body && !dialog.contains(target)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const controls = dialog.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!controls.length) return;
      const first = controls[0]!;
      const last = controls[controls.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      for (const el of held) releaseInert(el);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [ref]);
}
