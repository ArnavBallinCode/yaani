import { useSyncExternalStore } from "react";

const never = () => () => {};

/** False until the page's code is running. A press before that is lost, so buttons that wait for it stay disabled. */
export const useReady = (): boolean => useSyncExternalStore(never, () => true, () => false);
