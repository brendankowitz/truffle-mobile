/** Whether this is the app from a shop. That one carries its own files, so nothing newer can be fetched, and must never get others. */
export const isWrapped = (): boolean => 'Capacitor' in window;
