import { createContext } from 'react';

/**
 * The way to a screen's other tabs, from a chat that opens on its own. The link beside the host's name calls it; where nothing
 * provides it, the link is not drawn.
 */
export const ScreenMore = createContext<(() => void) | null>(null);
