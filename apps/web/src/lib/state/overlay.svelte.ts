/** The one overlay open over the app, if any. */
export const overlay = $state<{ open: 'palette' | 'keys' | null }>({ open: null });
