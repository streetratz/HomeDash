import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useBlocker, type BlockerFunction } from 'react-router-dom';
import { DiscardPrompt } from '../DiscardPrompt.js';

type Draft = {
  reset: () => void;
  overlay?: string | undefined;
  saved?: (() => boolean) | undefined;
  keep?: (() => void) | undefined;
};
const Drafts = createContext<Set<Draft> | null>(null);

// React Router supports one blocker. A dialog and its underlying page can both have edits.
export function SettingsDrafts({ children, active }: { children: ReactNode; active: boolean }) {
  const [drafts] = useState(() => new Set<Draft>());
  return (
    <Drafts.Provider value={drafts}>
      {children}
      {active && <DraftNavigation drafts={drafts} />}
    </Drafts.Provider>
  );
}

function DraftNavigation({ drafts }: { drafts: Set<Draft> }) {
  const leaving = useRef<Draft[]>([]);
  const shouldBlock: BlockerFunction = ({ currentLocation, nextLocation }) => {
    const from = new URLSearchParams(currentLocation.search);
    const to = new URLSearchParams(nextLocation.search);
    const pageChanged =
      currentLocation.pathname !== nextLocation.pathname ||
      from.get('tab') !== to.get('tab') ||
      from.get('panel') !== to.get('panel');
    leaving.current = [...drafts].filter(
      ({ overlay, saved }) =>
        !saved?.() && (pageChanged || (overlay && from.get(overlay) !== to.get(overlay))),
    );
    return leaving.current.length > 0;
  };
  const blocker = useBlocker(shouldBlock);
  return (
    <>
      {blocker.state === 'blocked' && (
        <DiscardPrompt
          keep={() => {
            for (const draft of leaving.current) draft.keep?.();
            leaving.current = [];
            blocker.reset();
          }}
          discard={() => {
            for (const draft of leaving.current) draft.reset();
            leaving.current = [];
            blocker.proceed();
          }}
        />
      )}
    </>
  );
}

export function SettingsDraft({ reset, overlay, saved, keep }: Draft) {
  const drafts = useContext(Drafts);
  useLayoutEffect(() => {
    const draft = { reset, overlay, saved, keep };
    drafts?.add(draft);
    function warn(event: BeforeUnloadEvent) {
      if (saved?.()) return;
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => {
      drafts?.delete(draft);
      window.removeEventListener('beforeunload', warn);
    };
  }, [drafts, reset, overlay, saved, keep]);
  return (
    <span role="status" className="mr-auto text-sm font-medium text-primary">
      Unsaved changes
    </span>
  );
}

export function useDraftClose(dirty: boolean, close: () => void) {
  const [confirming, setConfirming] = useState(false);
  return {
    requestClose: () => (dirty ? setConfirming(true) : close()),
    prompt: confirming && (
      <DiscardPrompt
        keep={() => setConfirming(false)}
        discard={() => {
          setConfirming(false);
          close();
        }}
      />
    ),
  };
}

const LocalDirty = createContext<{
  setDirty: (dirty: boolean) => void;
  close: () => void;
} | null>(null);

export function DraftBoundary({
  close,
  children,
}: {
  close: () => void;
  children: (requestClose: () => void) => ReactNode;
}) {
  const [dirty, setDirty] = useState(false);
  const { requestClose, prompt } = useDraftClose(dirty, close);
  return (
    <LocalDirty.Provider value={{ setDirty, close }}>
      {children(requestClose)}
      {prompt}
    </LocalDirty.Provider>
  );
}

export function LocalDraft() {
  const boundary = useContext(LocalDirty);
  const setDirty = boundary?.setDirty;
  useLayoutEffect(() => {
    setDirty?.(true);
    return () => setDirty?.(false);
  }, [setDirty]);
  return boundary && <SettingsDraft reset={boundary.close} />;
}
