<script setup>
import { ref, onMounted } from 'vue';
import { CRM_API_BASE, fetchConfig } from '../api/client.js';

const loading = ref(false);
const error = ref('');
const config = ref(null);

const PREF_KEY = 'quantgem_crm_ui_prefs';

const prefs = ref({
  pageSize: 30,
  showEmailFirst: true,
});

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (typeof parsed.pageSize === 'number') prefs.value.pageSize = parsed.pageSize;
    if (typeof parsed.showEmailFirst === 'boolean') prefs.value.showEmailFirst = parsed.showEmailFirst;
  } catch {
    // ignore
  }
}

function savePrefs() {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs.value));
  } catch {
    // ignore
  }
}

function applyPageSize(size) {
  prefs.value.pageSize = size;
  savePrefs();
}

function toggleShowEmailFirst() {
  prefs.value.showEmailFirst = !prefs.value.showEmailFirst;
  savePrefs();
}

onMounted(async () => {
  loadPrefs();
  loading.value = true;
  error.value = '';
  try {
    config.value = await fetchConfig();
  } catch (err) {
    console.error(err);
    error.value = err.message || '讀取系統設定失敗';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="settings-root">
    <header class="settings-header">
      <div>
        <h2>系統設定</h2>
        <p>檢視 CRM 服務狀態，並調整管理介面偏好。</p>
      </div>
    </header>

    <div v-if="error" class="alert alert--error">{{ error }}</div>
    <div v-else-if="loading" class="loading-card">載入中…</div>
    <div v-else class="settings-grid">
      <section class="card">
        <h3>服務連線資訊</h3>
        <div class="field-row">
          <span class="field-label">CRM API Base</span>
          <span class="field-value">{{ CRM_API_BASE }}</span>
        </div>
        <div class="field-row" v-if="config?.api_base">
          <span class="field-label">後端回報 API Base</span>
          <span class="field-value">{{ config.api_base }}</span>
        </div>
        <div class="field-row" v-if="config?.db">
          <span class="field-label">資料庫</span>
          <span class="field-value">{{ config.db.name }} @ {{ config.db.host }}:{{ config.db.port }}</span>
        </div>
        <div class="field-row" v-if="config?.env">
          <span class="field-label">執行環境</span>
          <span class="field-value">{{ config.env.node_env }}</span>
        </div>
      </section>

      <section class="card">
        <h3>介面偏好</h3>
        <div class="field-row">
          <span class="field-label">顧客列表每頁顯示</span>
          <div class="field-value field-value--chips">
            <button
              type="button"
              class="chip-btn"
              :class="{ 'chip-btn--active': prefs.pageSize === 30 }"
              @click="applyPageSize(30)"
            >
              30 筆
            </button>
            <button
              type="button"
              class="chip-btn"
              :class="{ 'chip-btn--active': prefs.pageSize === 50 }"
              @click="applyPageSize(50)"
            >
              50 筆
            </button>
            <button
              type="button"
              class="chip-btn"
              :class="{ 'chip-btn--active': prefs.pageSize === 100 }"
              @click="applyPageSize(100)"
            >
              100 筆
            </button>
          </div>
        </div>
        <div class="field-row">
          <span class="field-label">顯示欄位偏好</span>
          <div class="field-value">
            <label class="toggle">
              <input type="checkbox" :checked="prefs.showEmailFirst" @change="toggleShowEmailFirst" />
              <span class="toggle__label">以 Email 為主顯示顧客（關閉時以姓名 / 暱稱優先）</span>
            </label>
          </div>
        </div>
        <p class="hint">目前偏好儲存在瀏覽器 LocalStorage，未來可擴充為後端同步。</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.settings-root {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.settings-header h2 {
  margin: 0 0 4px;
  font-size: 1.05rem;
}

.settings-header p {
  margin: 0;
  font-size: 0.86rem;
  color: rgba(148, 163, 184, 0.96);
}

.alert {
  padding: 8px 10px;
  border-radius: 10px;
  font-size: 0.86rem;
}

.alert--error {
  background: rgba(127, 29, 29, 0.9);
  color: #fee2e2;
}

.loading-card {
  border-radius: 14px;
  border: 1px solid rgba(30, 64, 175, 0.8);
  background: rgba(15, 23, 42, 0.96);
  padding: 20px;
  text-align: center;
  color: rgba(148, 163, 184, 0.96);
}

.settings-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 10px;
}

.card {
  border-radius: 14px;
  border: 1px solid rgba(30, 64, 175, 0.85);
  background: radial-gradient(circle at top left, rgba(56, 189, 248, 0.16), transparent 55%),
    rgba(15, 23, 42, 0.98);
  padding: 12px 14px;
}

.card h3 {
  margin: 0 0 8px;
  font-size: 0.92rem;
}

.field-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 4px 0;
  font-size: 0.84rem;
}

.field-label {
  color: rgba(148, 163, 184, 0.96);
}

.field-value {
  text-align: right;
}

.field-value--chips {
  display: flex;
  gap: 6px;
}

.chip-btn {
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.7);
  background: rgba(15, 23, 42, 0.96);
  color: #e5e7eb;
  padding: 3px 9px;
  font-size: 0.8rem;
  cursor: pointer;
}

.chip-btn--active {
  border-color: rgba(59, 130, 246, 0.95);
  background: linear-gradient(135deg, #38bdf8, #6366f1);
  color: #0b1120;
}

.toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.toggle__label {
  font-size: 0.82rem;
}

.hint {
  margin-top: 8px;
  font-size: 0.78rem;
  color: rgba(148, 163, 184, 0.9);
}

@media (max-width: 900px) {
  .settings-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
