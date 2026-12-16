import { useCallback, useEffect, useRef } from "react";

export function useKeyedDebounce(delayMs = 350): {
  schedule: <T extends unknown[]>(
    key: string,
    fn: (...args: T) => void,
    ...args: T
  ) => void;
  cancel: (key: string) => void;
  cancelAll: () => void;
} {
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const cancel = useCallback((key: string) => {
    const existing = timersRef.current.get(key);
    if (existing !== undefined) {
      clearTimeout(existing);
      timersRef.current.delete(key);
    }
  }, []);

  const cancelAll = useCallback(() => {
    for (const timer of timersRef.current.values()) {
      clearTimeout(timer);
    }
    timersRef.current.clear();
  }, []);

  useEffect(() => () => cancelAll(), [cancelAll]);

  const schedule = useCallback(
    <T extends unknown[]>(key: string, fn: (...args: T) => void, ...args: T) => {
      cancel(key);
      const timer = setTimeout(() => {
        timersRef.current.delete(key);
        fn(...args);
      }, delayMs);
      timersRef.current.set(key, timer);
    },
    [cancel, delayMs],
  );

  return { schedule, cancel, cancelAll };
}
