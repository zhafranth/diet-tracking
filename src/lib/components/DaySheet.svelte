<script lang="ts">
  import { entries, updateDay, clearDay } from '../store';
  import { toKey, formatLongDate, DAYS_SHORT_ID } from '../date';

  interface Props {
    date: Date | null;
    onClose: () => void;
  }
  let { date, onClose }: Props = $props();

  let noFried = $state<boolean | undefined>(undefined);
  let dietKept = $state<boolean | undefined>(undefined);
  let weightStr = $state<string>('');
  let note = $state<string>('');

  $effect(() => {
    if (date) {
      const e = $entries[toKey(date)] ?? {};
      noFried = e.noFried;
      dietKept = e.dietKept;
      weightStr = typeof e.weight === 'number' ? String(e.weight) : '';
      note = e.note ?? '';
    }
  });

  function save() {
    if (!date) return;
    const weight = weightStr.trim() === '' ? undefined : parseFloat(weightStr.replace(',', '.'));
    updateDay(toKey(date), {
      noFried,
      dietKept,
      weight: weight !== undefined && !Number.isNaN(weight) ? weight : undefined,
      note,
    });
    onClose();
  }

  function erase() {
    if (!date) return;
    clearDay(toKey(date));
    onClose();
  }

  function set(field: 'noFried' | 'dietKept', val: boolean | undefined) {
    if (field === 'noFried') noFried = val;
    else dietKept = val;
  }

  let weekdayLabel = $derived(date ? DAYS_SHORT_ID[(date.getDay() + 6) % 7] : '');
</script>

{#if date}
  <div
    class="scrim"
    role="presentation"
    onclick={onClose}
    onkeydown={(e) => e.key === 'Escape' && onClose()}
  ></div>

  <div class="sheet" role="dialog" aria-modal="true" aria-label="Catat hari" tabindex="-1">
    <div class="handle" aria-hidden="true"></div>

    <header class="hd">
      <div class="hd-row">
        <div class="hd-l">
          <div class="hd-kicker">{weekdayLabel}</div>
          <h3 class="title">{formatLongDate(date)}</h3>
        </div>
        <button class="close" onclick={onClose} aria-label="Tutup">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
    </header>

    <div class="group">
      <div class="row">
        <div class="row-l">
          <div class="icon icon-peach">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M12 3c4 0 7 2.5 7 6 0 2-1.5 3-1.5 5 0 3.5-2.5 5.5-5.5 5.5S6.5 17.5 6.5 14c0-2-1.5-3-1.5-5 0-3.5 3-6 7-6z"/>
            </svg>
          </div>
          <div class="row-text">
            <div class="row-title">Hindari gorengan</div>
            <div class="row-sub">
              {#if noFried === true}berhasil hari ini{:else if noFried === false}terlanggar{:else}belum dicatat{/if}
            </div>
          </div>
        </div>
        <div class="seg" role="group" aria-label="Hindari gorengan">
          <button
            type="button"
            class="seg-btn"
            class:active={noFried === true}
            onclick={() => set('noFried', noFried === true ? undefined : true)}
          >Ya</button>
          <button
            type="button"
            class="seg-btn off"
            class:active={noFried === false}
            onclick={() => set('noFried', noFried === false ? undefined : false)}
          >Tidak</button>
        </div>
      </div>

      <div class="row">
        <div class="row-l">
          <div class="icon icon-green">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M20 4c-6 0-10 4-12 8-2-1-4-1-4-1s1 5 5 7c2 1 6 0 8-3 2-3 3-7 3-11z"/>
            </svg>
          </div>
          <div class="row-text">
            <div class="row-title">Jaga pola makan</div>
            <div class="row-sub">
              {#if dietKept === true}terjaga{:else if dietKept === false}terlewat{:else}belum dicatat{/if}
            </div>
          </div>
        </div>
        <div class="seg" role="group" aria-label="Jaga pola makan">
          <button
            type="button"
            class="seg-btn"
            class:active={dietKept === true}
            onclick={() => set('dietKept', dietKept === true ? undefined : true)}
          >Ya</button>
          <button
            type="button"
            class="seg-btn off"
            class:active={dietKept === false}
            onclick={() => set('dietKept', dietKept === false ? undefined : false)}
          >Tidak</button>
        </div>
      </div>
    </div>

    <div class="field">
      <label class="field-label" for="w">
        <span class="icon icon-blue sm">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 7h14l-1.4 12.3a2 2 0 0 1-2 1.7H8.4a2 2 0 0 1-2-1.7L5 7z"/>
            <path d="M9 7a3 3 0 0 1 6 0"/>
          </svg>
        </span>
        <span>Berat badan</span>
      </label>
      <div class="weight-input">
        <input
          id="w"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          placeholder="0.0"
          class="num"
          bind:value={weightStr}
        />
        <span class="unit num">kg</span>
      </div>
    </div>

    <div class="field">
      <label class="field-label" for="n">
        <span class="icon icon-pink sm">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 5h16M4 12h16M4 19h10"/>
          </svg>
        </span>
        <span>Catatan singkat</span>
      </label>
      <textarea
        id="n"
        rows="2"
        placeholder="opsional — apa yang dimakan, mood, dsb."
        bind:value={note}
      ></textarea>
    </div>

    <footer class="actions">
      <button class="ghost" onclick={erase} type="button">Hapus</button>
      <button class="primary" onclick={save} type="button">Simpan</button>
    </footer>
  </div>
{/if}

<style>
  .scrim {
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.42);
    backdrop-filter: blur(3px);
    animation: fade 200ms ease both;
    z-index: 50;
  }

  .sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    max-width: 520px;
    margin: 0 auto;
    background: var(--surface);
    border-top-left-radius: 28px;
    border-top-right-radius: 28px;
    box-shadow: 0 -24px 60px -20px rgba(15, 23, 42, 0.30);
    padding: 8px 22px calc(22px + var(--safe-bottom));
    animation: rise 260ms cubic-bezier(.18,.89,.32,1.2) both;
    z-index: 60;
  }

  .handle {
    width: 38px;
    height: 4px;
    border-radius: 999px;
    background: var(--border);
    margin: 6px auto 14px;
  }

  .hd { margin-bottom: 16px; }
  .hd-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }
  .hd-l { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .hd-kicker {
    font-size: 11px;
    color: var(--green);
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .title {
    margin: 0;
    font-size: 22px;
    font-weight: 700;
    color: var(--ink);
    letter-spacing: -0.02em;
    line-height: 1.1;
  }
  .close {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: var(--surface-2);
    color: var(--ink-soft);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
  }

  .group {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 16px;
  }

  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 12px 12px 12px;
    background: var(--surface-2);
    border-radius: 18px;
  }
  .row-l {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }
  .row-text { display: flex; flex-direction: column; min-width: 0; }
  .row-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--ink);
    line-height: 1.2;
  }
  .row-sub {
    margin-top: 2px;
    font-size: 11px;
    color: var(--ink-faint);
    font-weight: 500;
  }

  .icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
  }
  .icon.sm { width: 22px; height: 22px; border-radius: 7px; }
  .icon-peach { background: var(--orange-bg); color: var(--orange); }
  .icon-green { background: var(--green-bg);  color: var(--green); }
  .icon-blue  { background: var(--blue-bg);   color: var(--blue); }
  .icon-pink  { background: var(--pink-bg);   color: var(--pink); }

  .seg {
    display: inline-flex;
    background: var(--surface);
    border-radius: 999px;
    padding: 3px;
    flex: 0 0 auto;
    border: 1px solid var(--border);
  }
  .seg-btn {
    padding: 7px 12px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    color: var(--ink-faint);
    background: transparent;
    transition: background 160ms ease, color 160ms ease;
  }
  .seg-btn.active {
    background: var(--green);
    color: white;
  }
  .seg-btn.off.active {
    background: var(--red);
    color: white;
  }

  .field { margin-bottom: 14px; }
  .field-label {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-soft);
    margin-bottom: 8px;
  }
  .weight-input {
    display: flex;
    align-items: baseline;
    gap: 10px;
    padding: 12px 16px;
    background: var(--surface-2);
    border-radius: 14px;
  }
  .weight-input input {
    flex: 1;
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.02em;
    width: 100%;
    color: var(--ink);
  }
  .weight-input .unit {
    font-size: 12px;
    color: var(--ink-faint);
    font-weight: 600;
  }

  .field textarea {
    width: 100%;
    padding: 12px 16px;
    background: var(--surface-2);
    border-radius: 14px;
    font-size: 14px;
    font-weight: 500;
    color: var(--ink);
    line-height: 1.5;
    resize: none;
  }
  .field textarea::placeholder { color: var(--ink-faint); font-weight: 500; }

  .actions {
    display: flex;
    gap: 10px;
    margin-top: 14px;
  }
  .ghost, .primary {
    flex: 1;
    padding: 14px 0;
    border-radius: 999px;
    text-align: center;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.01em;
    transition: transform 120ms ease, background 160ms ease;
  }
  .ghost {
    background: var(--surface-2);
    color: var(--ink-soft);
  }
  .primary {
    background: var(--green);
    color: white;
    box-shadow: 0 8px 18px -10px rgba(22, 163, 74, 0.6);
  }
  .ghost:active { background: var(--red-bg); color: var(--red); transform: translateY(1px); }
  .primary:active { transform: translateY(1px); background: var(--green-2); }

  @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes rise {
    from { transform: translateY(40px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }
</style>
