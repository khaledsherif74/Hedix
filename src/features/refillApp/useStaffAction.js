import { useRef, useState } from 'react';
import { refusalOf } from './staffRules';

export function useStaffAction() {
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const lastRef = useRef(null);
  const busyRef = useRef(false);

  const execute = async (fn) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    lastRef.current = fn;
    try {
      const result = await fn();
      if (result && result.error) {
        setOutcome(refusalOf(result.error));
        return false;
      }
      setOutcome(null);
      lastRef.current = null;
      return result ? result.data || {} : {};
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return {
    busy,
    outcome,
    run: execute,
    retry: () => (lastRef.current ? execute(lastRef.current) : Promise.resolve(false)),
    dismiss: () => setOutcome(null),
  };
}
