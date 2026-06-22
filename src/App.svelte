<script lang="ts">
  import StatsHeader from './lib/components/StatsHeader.svelte';
  import Calendar from './lib/components/Calendar.svelte';
  import WeightChart from './lib/components/WeightChart.svelte';
  import DaySheet from './lib/components/DaySheet.svelte';

  let selected = $state<Date | null>(null);

  function openDay(d: Date) {
    selected = d;
  }
  function closeSheet() {
    selected = null;
  }
</script>

<main>
  <StatsHeader />
  <Calendar onSelectDay={openDay} />
  <WeightChart />

  <p class="footnote">Tersimpan lokal · tanpa akun · bisa offline</p>
</main>

<DaySheet date={selected} onClose={closeSheet} />

<style>
  main { display: block; }
  .footnote {
    margin: 4px calc(var(--gutter) + 8px) 0;
    padding: 12px 0 0;
    color: var(--ink-faint);
    font-size: 11px;
    line-height: 1.55;
    text-align: center;
    font-weight: 500;
  }
</style>
