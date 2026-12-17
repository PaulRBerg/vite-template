import { useSyncExternalStore } from "react";

// React switches snapshots on hydration. There are no later updates to subscribe to.
const subscribe = () => () => undefined;

export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
