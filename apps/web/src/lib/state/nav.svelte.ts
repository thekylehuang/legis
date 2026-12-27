import { page } from '$app/state';
import { CalendarDays, ChartColumn, Info, Library } from '@lucide/svelte';

export const NAV = [
  { href: '/books', label: 'books', keys: 'g b', icon: Library },
  { href: '/calendar', label: 'calendar', keys: 'g c', icon: CalendarDays },
  { href: '/stats', label: 'stats', keys: 'g s', icon: ChartColumn },
  { href: '/about', label: 'about', keys: 'g a', icon: Info },
];

/** Where the current page sits in `NAV`, or -1. */
export const activeNav = () =>
  NAV.findIndex(({ href }) => `${page.url.pathname}/`.startsWith(`${href}/`));
