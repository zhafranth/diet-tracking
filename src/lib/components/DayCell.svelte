<script lang="ts">
  import type { DayEntry } from '../store';

  interface Props {
    date: Date;
    inMonth: boolean;
    isToday: boolean;
    isFuture: boolean;
    entry: DayEntry | undefined;
    onSelect: (d: Date) => void;
  }

  let { date, inMonth, isToday, isFuture, entry, onSelect }: Props = $props();

  let hasWeight = $derived(typeof entry?.weight === 'number');

  let status = $derived.by<'full' | 'half' | 'miss' | 'empty'>(() => {
    const nf = entry?.noFried;
    const dk = entry?.dietKept;
    if (nf === false || dk === false) return 'miss';
    if (nf === true && dk === true) return 'full';
    if (nf === true || dk === true) return 'half';
    return 'empty';
  });
</script>

<button
  class="cell {status}"
  class:in-month={inMonth}
  class:out-month={!inMonth}
  class:today={isToday}
  class:future={isFuture}
  onclick={() => onSelect(date)}
  aria-label={`${date.getDate()}, ${entry ? 'logged' : 'not logged'}`}
>
  <span class="num day">{date.getDate()}</span>
  {#if hasWeight}
    <span class="num wt">{entry!.weight!.toFixed(1)}</span>
  {/if}
</button>

<style>
  .cell {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 6px 2px;
    aspect-ratio: 1 / 1.1;
    min-height: 44px;
    background: var(--surface-2);
    border-radius: 12px;
    text-align: center;
    transition: transform 120ms ease, background 160ms ease;
    border: 1px solid transparent;
  }
  .cell:active { transform: scale(0.94); }

  .day {
    font-size: 14px;
    font-weight: 600;
    color: var(--ink);
    line-height: 1;
    letter-spacing: -0.01em;
  }

  .out-month { background: transparent; }
  .out-month .day { color: var(--ink-faint); opacity: 0.5; }

  .future { background: transparent; }
  .future .day { color: var(--ink-faint); }

  /* Status */
  .cell.full {
    background: var(--green);
    border-color: var(--green);
  }
  .cell.full .day { color: white; }
  .cell.full .wt  { color: rgba(255, 255, 255, 0.82); }

  .cell.half {
    background: var(--green-bg);
  }
  .cell.half .day { color: var(--green); }
  .cell.half .wt  { color: var(--green); opacity: 0.8; }

  .cell.miss {
    background: var(--red-bg);
  }
  .cell.miss .day { color: var(--red); }
  .cell.miss .wt  { color: var(--red); opacity: 0.75; }

  /* Today marker — ring around the cell */
  .today {
    box-shadow: 0 0 0 2px var(--ink);
  }
  .cell.full.today {
    box-shadow: 0 0 0 2px var(--amber);
  }

  .wt {
    font-size: 9px;
    color: var(--ink-soft);
    font-weight: 500;
  }
</style>
