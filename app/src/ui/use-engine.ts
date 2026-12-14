import { useSyncExternalStore } from 'react';
import { getVersion, subscribe } from '../engine/store';
/** re-render whenever the engine changes anything */
export const useEngine = () => useSyncExternalStore(subscribe, getVersion, getVersion);
