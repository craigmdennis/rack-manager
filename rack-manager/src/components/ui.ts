import type { SystemStatus } from '../types';

/** Class names shared by the forms and buttons of every panel. */
export const inputCls = 'w-full px-2.5 py-1.5 bg-bg-input border border-border-primary rounded-lg text-text-primary text-[12px] focus:outline-none focus:border-accent';
export const selectCls = `${inputCls} pr-8 cursor-pointer`; // the caret comes from the select rule in index.css
export const labelCls = 'block text-[10px] uppercase tracking-wide text-text-muted mb-0.5';
export const btn = 'px-4 py-1.5 rounded-full text-[11px] font-medium border border-border-primary bg-button-bg text-button-text hover:border-text-muted transition-colors';
export const btnPrimary = 'px-4 py-1.5 rounded-full text-[11px] font-medium bg-accent border-none text-white hover:opacity-90 transition-opacity';
export const btnDanger = 'px-4 py-1.5 rounded-full text-[11px] font-medium border border-status-red-text text-status-red-text hover:bg-status-red-bg transition-colors';

/** Badge colours for a system's status. */
export function statusClass(status: SystemStatus): string {
  return status === 'active'
    ? 'bg-status-green-bg text-status-green-text'
    : status === 'planning'
      ? 'bg-status-amber-bg text-status-amber-text'
      : 'bg-status-grey-bg text-status-grey-text';
}

/** An id for a new record: the name as a slug, plus the time so two records of one name differ. */
export const newId = (name: string) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '')}-${Date.now()}`;
