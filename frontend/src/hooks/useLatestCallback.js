import { useCallback, useLayoutEffect, useRef } from "react";

// Keep table columns stable while row actions use the current page callback.
export default function useLatestCallback(callback) {
  const callbackRef = useRef(callback);
  useLayoutEffect(() => {
    callbackRef.current = callback;
  }, [callback]);
  return useCallback((...args) => callbackRef.current(...args), []);
}
