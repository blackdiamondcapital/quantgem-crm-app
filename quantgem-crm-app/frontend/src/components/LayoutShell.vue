<script setup>
import { ref } from 'vue';

const props = defineProps({
  currentView: { type: String, default: 'customers' },
});

const emit = defineEmits(['update:view']);

const sidebarOpen = ref(true);

function setView(view) {
  emit('update:view', view);
}
</script>

<template>
  <div class="layout-root">
    <aside class="sidebar" :class="{ 'sidebar--collapsed': !sidebarOpen }">
      <div class="sidebar__brand">
        <i class="fas fa-gem"></i>
        <span class="sidebar__brand-text">QuantGem CRM</span>
      </div>
      <nav class="sidebar__nav">
        <button
          class="nav-item"
          :class="{ 'nav-item--active': currentView === 'customers' }"
          @click="setView('customers')"
        >
          <i class="fas fa-users"></i>
          <span>顧客管理</span>
        </button>
        <button
          class="nav-item"
          :class="{ 'nav-item--active': currentView === 'analytics' }"
          @click="setView('analytics')"
        >
          <i class="fas fa-chart-bar"></i>
          <span>分析儀表板</span>
        </button>
        <button
          class="nav-item"
          :class="{ 'nav-item--active': currentView === 'settings' }"
          @click="setView('settings')"
        >
          <i class="fas fa-sliders-h"></i>
          <span>系統設定</span>
        </button>
      </nav>
      <div class="sidebar__footer">
        <span class="sidebar__footer-text">Internal use only</span>
      </div>
    </aside>

    <div class="layout-main">
      <header class="topbar">
        <div class="topbar__left">
          <button class="topbar__toggle" type="button" @click="sidebarOpen = !sidebarOpen">
            <i class="fas" :class="sidebarOpen ? 'fa-angle-left' : 'fa-angle-right'"></i>
          </button>
          <div class="topbar__titles">
            <h1>顧客關係管理</h1>
            <p>檢視與管理 QuantGem 使用者的關係與互動紀錄</p>
          </div>
        </div>
        <div class="topbar__right">
          <div class="topbar__pill">
            <span class="topbar__pill-dot"></span>
            <span>連線到 CRM API</span>
          </div>
        </div>
      </header>

      <main class="layout-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.layout-root {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  height: 100vh;
  background: radial-gradient(circle at top left, #020617, #020617 40%, #020617);
  color: #e5e7eb;
}

.sidebar {
  width: 248px;
  background: radial-gradient(circle at top, rgba(30, 64, 175, 0.35), transparent 55%),
    rgba(15, 23, 42, 0.98);
  border-right: 1px solid rgba(30, 64, 175, 0.8);
  display: flex;
  flex-direction: column;
  padding: 14px 14px 10px;
}

.sidebar--collapsed {
  width: 72px;
}

.sidebar__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px 10px;
  border-bottom: 1px solid rgba(30, 64, 175, 0.7);
  margin-bottom: 10px;
}

.sidebar__brand i {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  background: radial-gradient(circle at 30% 0%, #38bdf8, #6366f1);
  box-shadow: 0 0 0 2px rgba(15, 23, 42, 0.95), 0 0 24px rgba(37, 99, 235, 0.9);
}

.sidebar__brand-text {
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  font-size: 0.86rem;
  color: #e5e7eb;
}

.sidebar--collapsed .sidebar__brand-text {
  display: none;
}

.sidebar__nav {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-item {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: #cbd5f5;
  font-size: 0.86rem;
  cursor: pointer;
  transition: all 0.18s ease;
}

.nav-item i {
  width: 18px;
  text-align: center;
}

.nav-item span {
  white-space: nowrap;
}

.nav-item--active {
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.24), rgba(129, 140, 248, 0.32));
  border-color: rgba(129, 140, 248, 0.9);
  color: #f9fafb;
}

.nav-item:not(.nav-item--active):hover {
  background: rgba(30, 64, 175, 0.7);
  border-color: rgba(56, 189, 248, 0.8);
}

.nav-item--disabled {
  opacity: 0.6;
  cursor: default;
}

.nav-item__badge {
  margin-left: auto;
  font-size: 0.7rem;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.7);
}

.sidebar__footer {
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid rgba(30, 64, 175, 0.7);
}

.sidebar__footer-text {
  font-size: 0.72rem;
  color: rgba(148, 163, 184, 0.9);
}

.layout-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 18px;
  border-bottom: 1px solid rgba(30, 64, 175, 0.8);
  background: linear-gradient(90deg, rgba(15, 23, 42, 0.98), rgba(15, 23, 42, 0.96));
}

.topbar__left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.topbar__toggle {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.7);
  background: rgba(15, 23, 42, 0.96);
  color: #e5e7eb;
  cursor: pointer;
}

.topbar__titles h1 {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 600;
}

.topbar__titles p {
  margin: 2px 0 0;
  font-size: 0.8rem;
  color: rgba(148, 163, 184, 0.95);
}

.topbar__right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.topbar__pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(34, 197, 94, 0.7);
  font-size: 0.78rem;
  color: #bbf7d0;
}

.topbar__pill-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #22c55e;
  box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.35);
}

.layout-content {
  flex: 1;
  min-height: 0;
  padding: 14px 18px 16px;
  overflow: auto;
}

@media (max-width: 900px) {
  .layout-root {
    grid-template-columns: 72px minmax(0, 1fr);
  }

  .sidebar {
    width: 72px;
  }

  .sidebar__brand-text {
    display: none;
  }
}
</style>
