import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

interface OverlayHistoryState {
  overlay?: string;
}

/**
 * Drives an overlay (dialog, picker) from a URL search param so the browser's
 * Back button closes it instead of leaving the page, and a link can open it.
 *
 * `open` pushes a history entry marked with the key. `close` pops that entry
 * when it was pushed here, or removes the param in place when the overlay was
 * opened by a deep link, so closing never adds an entry or leaves the page.
 */
export function useOverlayParam(key: string) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const value = searchParams.get(key);
  const historyState = location.state as OverlayHistoryState | null;
  const pushedHere = historyState?.overlay === key;
  // Guards against a second close (for example Esc plus onOpenChange) popping
  // a second history entry before the first navigation has rendered.
  const closingRef = useRef(false);

  useEffect(() => {
    closingRef.current = false;
  }, [value]);

  const cancelClose = useCallback(() => {
    closingRef.current = false;
  }, []);

  const open = useCallback(
    (next = '1') => {
      const params = new URLSearchParams(searchParams);
      params.set(key, next);
      if (value !== null) {
        setSearchParams(params, { replace: true, state: location.state as unknown });
      } else {
        setSearchParams(params, { state: { overlay: key } satisfies OverlayHistoryState });
      }
    },
    [key, location.state, searchParams, setSearchParams, value],
  );

  const close = useCallback(() => {
    if (value === null || closingRef.current) return;
    closingRef.current = true;
    if (pushedHere) {
      void navigate(-1);
      return;
    }
    const params = new URLSearchParams(searchParams);
    params.delete(key);
    setSearchParams(params, { replace: true, state: null });
  }, [key, navigate, pushedHere, searchParams, setSearchParams, value]);

  return { value, open, close, cancelClose } as const;
}
