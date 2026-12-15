
import { useSyncExternalStore } from "react";
import { useColorScheme as useRNColorScheme } from "react-native";

/**
 * To support static rendering, return light during server rendering
 * and use the actual color scheme on the client.
 */
const subscribe = () => () => {};

const getServerSnapshot = () => false;
const getClientSnapshot = () => true;

export function useColorScheme() {
  const hasHydrated = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const colorScheme = useRNColorScheme();

  return hasHydrated ? colorScheme : "light";
}
