<script lang="ts">
  import { streak, latestWeight, startWeight, todayEntry } from '../store';
  import { theme, toggleTheme } from '../theme';

  let today = new Date();

  let delta = $derived.by(() => {
    if (!$latestWeight || !$startWeight) return null;
    if ($latestWeight.key === $startWeight.key) return 0;
    return $latestWeight.weight - $startWeight.weight;
  });

  let deltaSign = $derived(delta == null ? '' : delta > 0 ? '+' : delta < 0 ? '−' : '±');
  let deltaAbs = $derived(delta == null ? null : Math.abs(delta));

  let greeting = $derived.by(() => {
    const h = today.getHours();
    if (h < 11) return 'Selamat pagi';
    if (h < 15) return 'Selamat siang';
    if (h < 19) return 'Selamat sore';
    return 'Selamat malam';
  });

  // Today's score: 0, 1, or 2
  let todayScore = $derived(
    (($todayEntry?.noFried === true) ? 1 : 0) +
    (($todayEntry?.dietKept === true) ? 1 : 0)
  );
</script>

<header class="stats">
  <div class="top reveal d-1">
    <div>
      <div class="kicker">Halo</div>
      <h1 class="greet">{greeting}<span class="dot">.</span></h1>
    </div>
    <button
      class="theme-toggle"
      onclick={toggleTheme}
      aria-label={$theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
      aria-pressed={$theme === 'dark'}
      title={$theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
    >
      {#if $theme === 'dark'}
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4"/>
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
        </svg>
      {:else}
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>
        </svg>
      {/if}
    </button>
  </div>

  <div class="cards">
    <div class="card streak-card reveal d-2">
      <div class="card-head">
        <div class="icon icon-orange" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M12 2.5s2.2 3 2.2 6.1c0 1.4-.6 2.4-.6 2.4s1.8-.8 2.8-2.6c1.4 3.4-.9 6.2-.9 8.1a5.5 5.5 0 1 1-11 0c0-3 3-5 3-8.1 0-3.4 4.5-5.9 4.5-5.9z"/>
          </svg>
        </div>
        <span class="label">Streak</span>
      </div>
      <div class="value">
        <span class="num big">{$streak}</span>
        <span class="unit">hari</span>
      </div>
      <div class="sub">
        {#if $streak === 0}
          mulai hari ini
        {:else}
          jaga makan & no gorengan
        {/if}
      </div>
    </div>

    <div class="card weight-card reveal d-3">
      <div class="card-head">
        <div class="icon icon-blue" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 7h14l-1.4 12.3a2 2 0 0 1-2 1.7H8.4a2 2 0 0 1-2-1.7L5 7z"/>
            <path d="M9 7a3 3 0 0 1 6 0"/>
            <path d="M9.5 11l1.2 3 1.2-3"/>
            <path d="M13.5 11l1.2 3 1.2-3"/>
          </svg>
        </div>
        <span class="label">Berat</span>
      </div>
      {#if $latestWeight}
        <div class="value">
          <span class="num big">{$latestWeight.weight.toFixed(1)}</span>
          <span class="unit">kg</span>
        </div>
      {:else}
        <div class="value">
          <span class="num big muted">—</span>
          <span class="unit">kg</span>
        </div>
      {/if}
      <div class="sub">
        {#if delta == null}
          belum ada catatan
        {:else}
          <span class="pill" class:down={delta < 0} class:up={delta > 0} class:flat={delta === 0}>
            {#if delta < 0}
              <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10l5 5 5-5"/></svg>
            {:else if delta > 0}
              <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 14l5-5 5 5"/></svg>
            {:else}
              <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 12h12"/></svg>
            {/if}
            <span class="num">{delta === 0 ? '0.0' : `${deltaSign}${deltaAbs!.toFixed(1)}`}</span>
          </span>
          <span class="since">sejak awal</span>
        {/if}
      </div>
    </div>
  </div>

  <div class="today reveal d-3">
    <div class="today-l">
      <span class="label">Hari ini</span>
      <span class="today-score">
        <span class="num big-2">{todayScore}</span>
        <span class="of">/ 2 target</span>
      </span>
    </div>
    <div class="today-r" aria-hidden="true">
      <span class="chip" class:done={$todayEntry?.noFried === true} class:miss={$todayEntry?.noFried === false}>
        <span class="chip-ic chip-ic-peach">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
            <path d="M12 3c4 0 7 2.5 7 6 0 2-1.5 3-1.5 5 0 3.5-2.5 5.5-5.5 5.5S6.5 17.5 6.5 14c0-2-1.5-3-1.5-5 0-3.5 3-6 7-6z"/>
          </svg>
        </span>
        <span class="chip-tx">no gorengan</span>
      </span>
      <span class="chip" class:done={$todayEntry?.dietKept === true} class:miss={$todayEntry?.dietKept === false}>
        <span class="chip-ic chip-ic-green">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
            <path d="M20 4c-6 0-10 4-12 8-2-1-4-1-4-1s1 5 5 7c2 1 6 0 8-3 2-3 3-7 3-11z"/>
          </svg>
        </span>
        <span class="chip-tx">jaga makan</span>
      </span>
    </div>
  </div>
</header>

<style>
  .stats {
    padding: 22px calc(var(--gutter) + 8px) 8px;
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 18px;
  }
  .kicker {
    font-size: 12px;
    color: var(--ink-faint);
    font-weight: 600;
    letter-spacing: 0.02em;
    margin-bottom: 2px;
  }
  .greet {
    margin: 0;
    font-size: clamp(22px, 6.6vw, 28px);
    font-weight: 700;
    letter-spacing: -0.025em;
    color: var(--ink);
    line-height: 1.05;
  }
  .greet .dot { color: var(--green); }

  .theme-toggle {
    width: 42px;
    height: 42px;
    border-radius: 14px;
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--ink-soft);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    box-shadow: var(--shadow-card);
    transition: transform 120ms ease, background 200ms ease, color 200ms ease, border-color 200ms ease;
  }
  .theme-toggle:active { transform: scale(0.96); }
  .theme-toggle:hover { color: var(--ink); }
  :global([data-theme="dark"]) .theme-toggle { color: var(--amber); }
  :global([data-theme="dark"]) .theme-toggle:hover { color: var(--amber); background: var(--amber-bg); }

  .cards {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 12px;
  }

  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-lg);
    padding: 14px 14px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    box-shadow: var(--shadow-card);
    min-width: 0;
  }

  .card-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .icon {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
  }
  .icon-orange { background: var(--orange-bg); color: var(--orange); }
  .icon-blue   { background: var(--blue-bg);   color: var(--blue); }

  .value {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    line-height: 1;
  }
  .num.big {
    font-size: 30px;
    font-weight: 700;
    color: var(--ink);
    letter-spacing: -0.03em;
  }
  .num.big.muted { color: var(--ink-faint); }
  .num.big-2 {
    font-size: 22px;
    font-weight: 700;
    color: var(--ink);
    letter-spacing: -0.02em;
  }
  .unit {
    font-family: var(--font-sans);
    font-size: 11px;
    font-weight: 600;
    color: var(--ink-faint);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .sub {
    font-size: 11.5px;
    color: var(--ink-soft);
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .pill {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 3px 8px;
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--ink-soft);
    font-size: 11px;
  }
  .pill.down { background: var(--green-bg); color: var(--green); }
  .pill.up   { background: var(--red-bg);   color: var(--red); }
  .pill.flat { background: var(--surface-2); color: var(--ink-soft); }
  .since { color: var(--ink-faint); font-size: 10.5px; }

  /* Today summary strip */
  .today {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 14px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-lg);
    box-shadow: var(--shadow-card);
  }
  .today-l { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .today-score { display: inline-flex; align-items: baseline; gap: 6px; }
  .of {
    font-size: 11px;
    color: var(--ink-faint);
    font-weight: 600;
  }
  .today-r {
    display: inline-flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 6px;
    flex-shrink: 1;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px 6px 6px;
    background: var(--surface-2);
    border-radius: 999px;
    font-size: 11px;
    color: var(--ink-soft);
    font-weight: 600;
    border: 1px solid transparent;
    transition: background 160ms ease, color 160ms ease;
  }
  .chip-ic {
    width: 20px;
    height: 20px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--orange);
    background: var(--orange-bg);
  }
  .chip-ic-peach { color: var(--orange); background: var(--orange-bg); }
  .chip-ic-green { color: var(--green);  background: var(--green-bg); }
  .chip.done { background: var(--green-tint); color: var(--green); border-color: var(--green-bg); }
  .chip.done .chip-ic { background: var(--green); color: white; }
  .chip.miss { background: var(--red-bg); color: var(--red); }
  .chip.miss .chip-ic { background: var(--red); color: white; }
</style>
