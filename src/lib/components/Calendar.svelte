<script lang="ts">
  import DayCell from './DayCell.svelte';
  import { MONTHS_ID, DAYS_SHORT_ID, monthMatrix, addMonths, toKey, isSameDay } from '../date';
  import { entries } from '../store';

  interface Props {
    onSelectDay: (d: Date) => void;
  }
  let { onSelectDay }: Props = $props();

  const now = new Date();
  let year = $state(now.getFullYear());
  let month = $state(now.getMonth());

  let matrix = $derived(monthMatrix(year, month));
  let today = new Date();

  function go(delta: number) {
    const next = addMonths(year, month, delta);
    year = next.year;
    month = next.month;
  }

  function goToday() {
    year = today.getFullYear();
    month = today.getMonth();
  }

  let entriesSnap = $state($entries);
  entries.subscribe((v) => entriesSnap = v);
</script>

<section class="calendar reveal d-3">
  <div class="panel">
    <header class="cal-head">
      <div class="title-row">
        <div class="month-wrap">
          <h2 class="month-title">{MONTHS_ID[month]}</h2>
          <span class="year num">{year}</span>
        </div>
        <div class="nav">
          <button class="nav-btn" onclick={() => go(-1)} aria-label="Bulan sebelumnya">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>
          </button>
          <button class="today-btn" onclick={goToday}>Hari ini</button>
          <button class="nav-btn" onclick={() => go(1)} aria-label="Bulan berikutnya">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>
          </button>
        </div>
      </div>

      <div class="weekdays">
        {#each DAYS_SHORT_ID as d}
          <div class="weekday">{d}</div>
        {/each}
      </div>
    </header>

    <div class="grid">
      {#each matrix as row}
        {#each row as date}
          {@const key = toKey(date)}
          {@const inMonth = date.getMonth() === month}
          {@const isToday = isSameDay(date, today)}
          {@const isFuture = date.getTime() > today.getTime() && !isToday}
          <div class="cell-wrap">
            <DayCell
              {date}
              {inMonth}
              {isToday}
              {isFuture}
              entry={entriesSnap[key]}
              onSelect={onSelectDay}
            />
          </div>
        {/each}
      {/each}
    </div>

    <footer class="legend">
      <span class="legend-item">
        <span class="swatch full" aria-hidden="true"></span>
        target tercapai
      </span>
      <span class="legend-item">
        <span class="swatch half" aria-hidden="true"></span>
        setengah
      </span>
      <span class="legend-item">
        <span class="swatch miss" aria-hidden="true"></span>
        terlewat
      </span>
    </footer>
  </div>
</section>

<style>
  .calendar {
    padding: 12px calc(var(--gutter) + 8px) 18px;
  }
  .panel {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-xl);
    padding: 18px 14px 16px;
    box-shadow: var(--shadow-card);
  }

  .cal-head { padding: 0 4px 12px; }

  .title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 14px;
  }

  .month-wrap {
    display: inline-flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }
  .month-title {
    margin: 0;
    font-size: 22px;
    font-weight: 700;
    color: var(--ink);
    letter-spacing: -0.02em;
    line-height: 1;
  }
  .year {
    font-size: 13px;
    color: var(--ink-faint);
    letter-spacing: -0.01em;
  }

  .nav { display: inline-flex; align-items: center; gap: 6px; }
  .nav-btn {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    color: var(--ink-soft);
    background: var(--surface-2);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: background 160ms ease, color 160ms ease, transform 120ms ease;
  }
  .nav-btn:active { transform: scale(0.94); }
  .nav-btn:hover { background: var(--green-bg); color: var(--green); }

  .today-btn {
    padding: 7px 12px;
    border-radius: 999px;
    background: var(--green);
    color: white;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.01em;
    transition: background 160ms ease, transform 120ms ease;
  }
  .today-btn:active { transform: scale(0.96); background: var(--green-2); }

  .weekdays {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    padding: 4px 0 6px;
  }
  .weekday {
    padding: 4px 0;
    text-align: center;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--ink-faint);
    min-width: 0;
  }
  .weekday:nth-child(6),
  .weekday:nth-child(7) { color: var(--orange); }

  .grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }
  .cell-wrap { min-width: 0; }

  .legend {
    display: flex;
    gap: 14px;
    padding: 14px 4px 0;
    flex-wrap: wrap;
    justify-content: center;
    font-size: 10.5px;
    color: var(--ink-faint);
    font-weight: 500;
  }
  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .swatch {
    width: 10px;
    height: 10px;
    border-radius: 4px;
  }
  .swatch.full { background: var(--green); }
  .swatch.half { background: var(--green-bg); }
  .swatch.miss { background: var(--red-bg); border: 1px solid var(--red); border-radius: 4px; opacity: 0.7; }
</style>
