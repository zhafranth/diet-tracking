<script lang="ts">
  import { entries } from '../store';
  import { toKey, fromKey, DAYS_SHORT_ID, MONTHS_ID } from '../date';

  const MS_DAY = 86_400_000;
  const MAX_DAYS = 7;

  function startOfDay(d: Date): Date {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function addDays(d: Date, n: number): Date {
    const r = new Date(d);
    r.setDate(r.getDate() + n);
    return r;
  }
  function diffDays(a: Date, b: Date): number {
    return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / MS_DAY);
  }

  const today = startOfDay(new Date());
  let endDate = $state<Date>(today);
  let startDate = $state<Date>(addDays(today, -6));

  let startStr = $derived(toKey(startDate));
  let endStr = $derived(toKey(endDate));
  let todayStr = toKey(today);

  function onStartChange(e: Event) {
    const v = (e.target as HTMLInputElement).value;
    if (!v) return;
    const next = fromKey(v);
    if (next.getTime() > endDate.getTime()) {
      // start cannot exceed end → clamp end
      endDate = next;
    }
    if (diffDays(endDate, next) > MAX_DAYS - 1) {
      endDate = addDays(next, MAX_DAYS - 1);
      if (endDate.getTime() > today.getTime()) endDate = today;
    }
    startDate = next;
  }

  function onEndChange(e: Event) {
    const v = (e.target as HTMLInputElement).value;
    if (!v) return;
    let next = fromKey(v);
    if (next.getTime() > today.getTime()) next = today;
    if (next.getTime() < startDate.getTime()) {
      startDate = next;
    }
    if (diffDays(next, startDate) > MAX_DAYS - 1) {
      startDate = addDays(next, -(MAX_DAYS - 1));
    }
    endDate = next;
  }

  function setLast7() {
    endDate = today;
    startDate = addDays(today, -6);
  }

  // Build day series for the selected range (inclusive, max 7 days)
  let series = $derived.by(() => {
    const span = Math.min(diffDays(endDate, startDate) + 1, MAX_DAYS);
    const days: { date: Date; key: string; weight: number | null }[] = [];
    for (let i = 0; i < span; i++) {
      const d = addDays(startDate, i);
      const k = toKey(d);
      const w = $entries[k]?.weight;
      days.push({ date: d, key: k, weight: typeof w === 'number' ? w : null });
    }
    return days;
  });

  let recorded = $derived(series.filter((p) => p.weight !== null) as { date: Date; key: string; weight: number }[]);
  let hasData = $derived(recorded.length > 0);

  let stats = $derived.by(() => {
    if (!hasData) return null;
    const ws = recorded.map((p) => p.weight);
    const min = Math.min(...ws);
    const max = Math.max(...ws);
    const avg = ws.reduce((a, b) => a + b, 0) / ws.length;
    const first = recorded[0].weight;
    const last = recorded[recorded.length - 1].weight;
    return { min, max, avg, delta: last - first };
  });

  // Chart geometry (intrinsic viewBox; CSS scales it)
  const VB_W = 320;
  const VB_H = 180;
  const PAD = { top: 22, right: 16, bottom: 30, left: 16 };
  const innerW = VB_W - PAD.left - PAD.right;
  const innerH = VB_H - PAD.top - PAD.bottom;

  let yScale = $derived.by(() => {
    if (!hasData) return { min: 0, max: 1 };
    const ws = recorded.map((p) => p.weight);
    let mn = Math.min(...ws);
    let mx = Math.max(...ws);
    if (mn === mx) {
      mn -= 0.5;
      mx += 0.5;
    } else {
      const span = mx - mn;
      mn -= span * 0.25;
      mx += span * 0.25;
    }
    return { min: mn, max: mx };
  });

  function xAt(i: number): number {
    const span = series.length;
    if (span <= 1) return PAD.left + innerW / 2;
    return PAD.left + (i * innerW) / (span - 1);
  }
  function yAt(v: number): number {
    const { min, max } = yScale;
    const t = (v - min) / (max - min || 1);
    return PAD.top + (1 - t) * innerH;
  }

  // Smooth path through recorded points using monotone-ish cubic bezier
  let pathData = $derived.by(() => {
    if (!hasData) return { line: '', area: '' };
    const pts = recorded.map((p) => {
      const idx = series.findIndex((s) => s.key === p.key);
      return { x: xAt(idx), y: yAt(p.weight) };
    });
    if (pts.length === 1) {
      const { x, y } = pts[0];
      return { line: `M ${x} ${y}`, area: '' };
    }
    let line = `M ${pts[0].x} ${pts[0].y}`;
    const tension = 0.35;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] ?? pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] ?? p2;
      const cp1x = p1.x + (p2.x - p0.x) * tension;
      const cp1y = p1.y + (p2.y - p0.y) * tension;
      const cp2x = p2.x - (p3.x - p1.x) * tension;
      const cp2y = p2.y - (p3.y - p1.y) * tension;
      line += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    const baseY = PAD.top + innerH;
    const last = pts[pts.length - 1];
    const first = pts[0];
    const area = `${line} L ${last.x} ${baseY} L ${first.x} ${baseY} Z`;
    return { line, area };
  });

  // Y gridlines
  let gridLines = $derived.by(() => {
    if (!hasData) return [] as { y: number; label: string }[];
    const { min, max } = yScale;
    const ticks = 3;
    const out: { y: number; label: string }[] = [];
    for (let i = 0; i <= ticks; i++) {
      const v = min + ((max - min) * (ticks - i)) / ticks;
      out.push({ y: PAD.top + (i * innerH) / ticks, label: v.toFixed(1) });
    }
    return out;
  });

  let activeIdx = $state<number | null>(null);

  function shortDate(d: Date): string {
    return `${d.getDate()} ${MONTHS_ID[d.getMonth()].slice(0, 3)}`;
  }

  let rangeLabel = $derived(`${shortDate(startDate)} – ${shortDate(endDate)}`);
  let deltaSign = $derived(stats == null ? '' : stats.delta > 0 ? '+' : stats.delta < 0 ? '−' : '±');
</script>

<section class="chart-wrap reveal d-3">
  <div class="panel">
    <header class="ch-head">
      <div class="title-row">
        <div class="title-l">
          <div class="kicker">Tren Berat</div>
          <h2 class="title">{rangeLabel}</h2>
        </div>
        {#if stats}
          <span class="delta-pill"
            class:down={stats.delta < 0}
            class:up={stats.delta > 0}
            class:flat={stats.delta === 0}>
            {#if stats.delta < 0}
              <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10l5 5 5-5"/></svg>
            {:else if stats.delta > 0}
              <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 14l5-5 5 5"/></svg>
            {:else}
              <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 12h12"/></svg>
            {/if}
            <span class="num">{stats.delta === 0 ? '0.0' : `${deltaSign}${Math.abs(stats.delta).toFixed(1)}`} kg</span>
          </span>
        {/if}
      </div>

      <div class="range">
        <label class="date-field">
          <span class="dfl">Dari</span>
          <input
            type="date"
            value={startStr}
            max={todayStr}
            onchange={onStartChange}
          />
        </label>
        <span class="arrow" aria-hidden="true">→</span>
        <label class="date-field">
          <span class="dfl">Sampai</span>
          <input
            type="date"
            value={endStr}
            max={todayStr}
            onchange={onEndChange}
          />
        </label>
        <button class="preset" onclick={setLast7} type="button">7 hari</button>
      </div>
    </header>

    <div class="chart-box">
      {#if hasData}
        <svg
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="none"
          class="chart-svg"
          role="img"
          aria-label="Grafik berat badan"
        >
          <defs>
            <linearGradient id="wc-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--blue)" stop-opacity="0.30" />
              <stop offset="55%" stop-color="var(--blue)" stop-opacity="0.10" />
              <stop offset="100%" stop-color="var(--blue)" stop-opacity="0" />
            </linearGradient>
            <linearGradient id="wc-line" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="var(--green)" />
              <stop offset="100%" stop-color="var(--blue)" />
            </linearGradient>
            <filter id="wc-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.4" result="blur"/>
              <feMerge>
                <feMergeNode in="blur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {#each gridLines as g, i}
            <line
              class="grid-line"
              x1={PAD.left} x2={VB_W - PAD.right}
              y1={g.y} y2={g.y}
              stroke-dasharray={i === gridLines.length - 1 ? '0' : '2 4'}
            />
            <text class="grid-label" x={VB_W - PAD.right} y={g.y - 4} text-anchor="end">{g.label}</text>
          {/each}

          {#if pathData.area}
            <path d={pathData.area} fill="url(#wc-area)" />
          {/if}
          <path
            d={pathData.line}
            fill="none"
            stroke="url(#wc-line)"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
            filter="url(#wc-glow)"
          />

          {#each recorded as p}
            {@const idx = series.findIndex((s) => s.key === p.key)}
            {@const cx = xAt(idx)}
            {@const cy = yAt(p.weight)}
            <circle cx={cx} cy={cy} r="6" fill="var(--surface)" stroke="var(--blue)" stroke-width="2"/>
            {#if activeIdx === idx}
              <circle cx={cx} cy={cy} r="10" fill="var(--blue)" fill-opacity="0.15"/>
            {/if}
          {/each}

          {#if activeIdx !== null}
            {@const a = series[activeIdx]}
            {#if a && a.weight !== null}
              {@const tx = xAt(activeIdx)}
              {@const ty = yAt(a.weight)}
              {@const tipW = 64}
              {@const left = Math.max(PAD.left, Math.min(VB_W - PAD.right - tipW, tx - tipW / 2))}
              {@const top = Math.max(2, ty - 32)}
              <g class="tooltip">
                <rect x={left} y={top} width={tipW} height="22" rx="6" fill="var(--ink)" />
                <text x={left + tipW / 2} y={top + 15} text-anchor="middle" fill="var(--surface)" font-size="11" font-weight="600">
                  {a.weight.toFixed(1)} kg
                </text>
              </g>
            {/if}
          {/if}

          {#each series as p, i}
            {@const cx = xAt(i)}
            <rect
              x={cx - innerW / (Math.max(series.length, 2) * 2)}
              y={PAD.top}
              width={innerW / Math.max(series.length - 1, 1)}
              height={innerH}
              fill="transparent"
              role="button"
              tabindex="0"
              aria-label={`${shortDate(p.date)}${p.weight !== null ? `: ${p.weight.toFixed(1)} kg` : ': belum tercatat'}`}
              onpointerenter={() => p.weight !== null && (activeIdx = i)}
              onpointerleave={() => activeIdx = null}
              onfocus={() => p.weight !== null && (activeIdx = i)}
              onblur={() => activeIdx = null}
              onclick={() => p.weight !== null && (activeIdx = activeIdx === i ? null : i)}
              onkeydown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && p.weight !== null) {
                  e.preventDefault();
                  activeIdx = activeIdx === i ? null : i;
                }
              }}
            />
          {/each}

          {#each series as p, i}
            <text
              class="x-label"
              x={xAt(i)} y={VB_H - 10}
              text-anchor="middle"
              class:today={p.key === todayStr}
            >
              {DAYS_SHORT_ID[(p.date.getDay() + 6) % 7]}
            </text>
            <text
              class="x-sub"
              x={xAt(i)} y={VB_H - 22}
              text-anchor="middle"
            >
              {p.date.getDate()}
            </text>
          {/each}
        </svg>
      {:else}
        <div class="empty">
          <div class="empty-ic" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 17l5-5 4 4 8-9"/>
              <path d="M14 7h6v6"/>
            </svg>
          </div>
          <div class="empty-tx">
            <strong>Belum ada catatan berat</strong>
            <span>Catat berat lewat kalender untuk melihat tren di sini.</span>
          </div>
        </div>
      {/if}
    </div>

    {#if stats}
      <div class="stats">
        <div class="stat">
          <span class="stat-l">Rata-rata</span>
          <span class="stat-v"><span class="num">{stats.avg.toFixed(1)}</span><span class="stat-u">kg</span></span>
        </div>
        <div class="divider" aria-hidden="true"></div>
        <div class="stat">
          <span class="stat-l">Terendah</span>
          <span class="stat-v"><span class="num low">{stats.min.toFixed(1)}</span><span class="stat-u">kg</span></span>
        </div>
        <div class="divider" aria-hidden="true"></div>
        <div class="stat">
          <span class="stat-l">Tertinggi</span>
          <span class="stat-v"><span class="num high">{stats.max.toFixed(1)}</span><span class="stat-u">kg</span></span>
        </div>
      </div>
    {/if}
  </div>
</section>

<style>
  .chart-wrap {
    padding: 0 calc(var(--gutter) + 8px) 18px;
  }
  .panel {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--r-xl);
    padding: 18px 14px 14px;
    box-shadow: var(--shadow-card);
  }

  .ch-head { padding: 0 4px 12px; }
  .title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 12px;
  }
  .title-l { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .kicker {
    font-size: 11px;
    color: var(--ink-faint);
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .title {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
    color: var(--ink);
    letter-spacing: -0.01em;
    line-height: 1.2;
  }

  .delta-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--ink-soft);
    font-size: 11.5px;
    font-weight: 600;
    flex: 0 0 auto;
  }
  .delta-pill.down { background: var(--green-bg); color: var(--green); }
  .delta-pill.up   { background: var(--red-bg);   color: var(--red); }
  .delta-pill.flat { background: var(--surface-2); color: var(--ink-soft); }

  .range {
    display: flex;
    align-items: stretch;
    gap: 8px;
    flex-wrap: wrap;
  }
  .date-field {
    flex: 1 1 0;
    min-width: 0;
    display: inline-flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 10px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 12px;
    transition: border-color 160ms ease;
  }
  .date-field:focus-within { border-color: var(--blue); }
  .dfl {
    font-size: 9.5px;
    font-weight: 700;
    color: var(--ink-faint);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .date-field input {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ink);
    padding: 0;
    width: 100%;
    min-width: 0;
    appearance: none;
    -webkit-appearance: none;
  }
  .date-field input::-webkit-calendar-picker-indicator {
    opacity: 0.55;
    cursor: pointer;
  }
  .arrow {
    align-self: center;
    color: var(--ink-faint);
    font-size: 14px;
    font-weight: 700;
  }
  .preset {
    padding: 0 14px;
    background: var(--green);
    color: white;
    border-radius: 12px;
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.01em;
    transition: background 160ms ease, transform 120ms ease;
    flex: 0 0 auto;
  }
  .preset:active { transform: scale(0.96); background: var(--green-2); }

  .chart-box {
    position: relative;
    width: 100%;
    padding: 4px 0 0;
  }
  .chart-svg {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;
    touch-action: pan-y;
  }

  .grid-line {
    stroke: var(--border);
    stroke-width: 1;
  }
  :global([data-theme="dark"]) .grid-line { stroke: var(--border-2); }

  .grid-label {
    font-family: var(--font-mono);
    font-size: 9px;
    fill: var(--ink-faint);
    font-weight: 600;
  }
  .x-label {
    font-family: var(--font-sans);
    font-size: 10px;
    font-weight: 700;
    fill: var(--ink-faint);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .x-label.today { fill: var(--green); }
  .x-sub {
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 700;
    fill: var(--ink-soft);
  }

  .tooltip rect {
    filter: drop-shadow(0 2px 6px rgba(15, 23, 42, 0.18));
  }

  .empty {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 22px 12px;
    background: var(--surface-2);
    border-radius: var(--r-lg);
    border: 1px dashed var(--border);
  }
  .empty-ic {
    width: 44px;
    height: 44px;
    flex: 0 0 auto;
    border-radius: 12px;
    background: var(--blue-bg);
    color: var(--blue);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .empty-tx { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .empty-tx strong { font-size: 13px; color: var(--ink); font-weight: 700; }
  .empty-tx span { font-size: 11.5px; color: var(--ink-soft); line-height: 1.4; }

  .stats {
    display: grid;
    grid-template-columns: 1fr 1px 1fr 1px 1fr;
    align-items: center;
    gap: 6px;
    margin-top: 14px;
    padding: 12px 6px;
    background: var(--surface-2);
    border-radius: var(--r-lg);
  }
  .divider { width: 1px; height: 22px; background: var(--border); margin: 0 auto; }
  .stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    min-width: 0;
  }
  .stat-l {
    font-size: 10px;
    font-weight: 700;
    color: var(--ink-faint);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .stat-v { display: inline-flex; align-items: baseline; gap: 3px; }
  .stat-v .num {
    font-size: 16px;
    font-weight: 700;
    color: var(--ink);
    letter-spacing: -0.02em;
  }
  .stat-v .num.low  { color: var(--green); }
  .stat-v .num.high { color: var(--red); }
  .stat-u {
    font-size: 9.5px;
    font-weight: 700;
    color: var(--ink-faint);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
</style>
