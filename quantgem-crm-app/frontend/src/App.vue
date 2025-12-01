<script setup>
import { ref } from 'vue';
import LayoutShell from './components/LayoutShell.vue';
import CustomersView from './views/CustomersView.vue';
import AnalyticsView from './views/AnalyticsView.vue';
import SettingsView from './views/SettingsView.vue';

const currentView = ref('customers');
</script>

<template>
  <LayoutShell :current-view="currentView" @update:view="currentView = $event">
    <CustomersView v-if="currentView === 'customers'" />
    <AnalyticsView v-else-if="currentView === 'analytics'" />
    <SettingsView v-else-if="currentView === 'settings'" />
    <div v-else class="placeholder-card">
      <div class="placeholder-card__inner">
        <h2>功能開發中</h2>
        <p>這個區塊預留給未來的其他模組。</p>
      </div>
    </div>
  </LayoutShell>
</template>

<style scoped>
.placeholder-card {
  border-radius: 16px;
  border: 1px dashed rgba(148, 163, 184, 0.6);
  background: rgba(15, 23, 42, 0.94);
  height: 100%;
  display: grid;
  place-items: center;
}

.placeholder-card__inner {
  text-align: center;
  color: rgba(148, 163, 184, 0.96);
}

.placeholder-card__inner h2 {
  margin: 0 0 6px;
}
</style>
