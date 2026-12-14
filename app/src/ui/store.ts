import { useSyncExternalStore } from 'react';
import { subscribe, getVersion } from '../engine/core';
/** re-render whenever the engine changes anything */
export const useEngine = () => useSyncExternalStore(subscribe, getVersion, getVersion);
