import { writable, derived, get } from 'svelte/store';
import { todayKey, fromKey } from './date';

export interface DayEntry {
  /** true if user avoided fried food */
  noFried?: boolean;
  /** true if user kept their diet plan */
  dietKept?: boolean;
  /** weight in kg */
  weight?: number;
  /** free-form short note */
  note?: string;
}

export type Entries = Record<string, DayEntry>;

const STORAGE_KEY = 'diet-journal:v1';

function load(): Entries {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed as Entries;
    return {};
  } catch {
    return {};
  }
}

function save(entries: Entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    /* quota or private mode — ignore */
  }
}

export const entries = writable<Entries>(load());

entries.subscribe((value) => save(value));

export function updateDay(key: string, patch: Partial<DayEntry>) {
  entries.update((all) => {
    const merged: DayEntry = { ...(all[key] ?? {}), ...patch };
    // Strip empty fields so the object stays clean
    const cleaned: DayEntry = {};
    if (merged.noFried !== undefined) cleaned.noFried = merged.noFried;
    if (merged.dietKept !== undefined) cleaned.dietKept = merged.dietKept;
    if (merged.weight !== undefined && !Number.isNaN(merged.weight)) cleaned.weight = merged.weight;
    if (merged.note && merged.note.trim()) cleaned.note = merged.note.trim();
    const isEmpty = cleaned.noFried === undefined
      && cleaned.dietKept === undefined
      && cleaned.weight === undefined
      && !cleaned.note;
    const next = { ...all };
    if (isEmpty) {
      delete next[key];
    } else {
      next[key] = cleaned;
    }
    return next;
  });
}

export function clearDay(key: string) {
  entries.update((all) => {
    if (!(key in all)) return all;
    const next = { ...all };
    delete next[key];
    return next;
  });
}

/** Streak of consecutive days (ending at or before today) where BOTH flags are true. */
export const streak = derived(entries, ($e) => {
  let count = 0;
  const cursor = new Date();
  // If today not logged yet, the streak still counts from yesterday backward.
  for (let i = 0; i < 365 * 5; i++) {
    const key = toKeyLocal(cursor);
    const entry = $e[key];
    if (entry?.noFried && entry?.dietKept) {
      count += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0 && !entry) {
      // Today not logged: skip past today without breaking the streak
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return count;
});

/** Latest non-null weight reading. */
export const latestWeight = derived(entries, ($e) => {
  const keys = Object.keys($e).sort();
  for (let i = keys.length - 1; i >= 0; i--) {
    const w = $e[keys[i]].weight;
    if (typeof w === 'number') {
      return { key: keys[i], weight: w, date: fromKey(keys[i]) };
    }
  }
  return null;
});

/** Earliest recorded weight (treated as starting point). */
export const startWeight = derived(entries, ($e) => {
  const keys = Object.keys($e).sort();
  for (let i = 0; i < keys.length; i++) {
    const w = $e[keys[i]].weight;
    if (typeof w === 'number') {
      return { key: keys[i], weight: w, date: fromKey(keys[i]) };
    }
  }
  return null;
});

/** Convenience: today's entry if any. */
export const todayEntry = derived(entries, ($e) => $e[todayKey()]);

export function snapshot(): Entries {
  return get(entries);
}

// Local helper to avoid circular import
function toKeyLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
