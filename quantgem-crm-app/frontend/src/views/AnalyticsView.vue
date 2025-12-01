<script setup>
import { ref, onMounted } from 'vue';
import { fetchMetrics } from '../api/client.js';

const loading = ref(false);
const error = ref('');
const metrics = ref(null);

onMounted(async () => {
  loading.value = true;
  error.value = '';
  try {
    metrics.value = await fetchMetrics();
  } catch (err) {
    console.error(err);
    error.value = err.message || '讀取指標失敗';
  } finally {
    loading.value = false;
  }
});

function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '0.0%';
  return `${(Number(value) * 100).toFixed(1)}%`;
}
</script>

<template>
  <div class="dash-root">
    <div class="dash-header">
      <div>
        <h2>CRM 總覽儀表板</h2>
        <p>快速了解目前顧客結構與 recurring 收入狀況。</p>
      </div>
    </div>

    <div v-if="error" class="alert alert--error">{{ error }}</div>
    <div v-else-if="loading" class="loading-card">載入中…</div>
    <div v-else-if="!metrics" class="loading-card">尚無資料。</div>
    <div v-else class="dash-content">
      <section class="cards-row">
        <div class="card stat-card">
          <div class="stat-card__label">總顧客數</div>
          <div class="stat-card__value">{{ metrics.total_customers ?? 0 }}</div>
          <div class="stat-card__hint">包含所有註冊使用者</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card__label">付費轉換率</div>
          <div class="stat-card__value">{{ formatPercent(metrics.conversion_rate) }}</div>
          <div class="stat-card__hint">付費顧客 / 總顧客數</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card__label">MRR（每月經常性收入）</div>
          <div class="stat-card__value">{{ metrics.mrr ?? 0 }}</div>
          <div class="stat-card__hint">來源：active 訂閱金額加總</div>
        </div>
      </section>

      <section class="cards-row">
        <div class="card cohort-card">
          <h3>顧客分群</h3>
          <div class="cohort-row">
            <span>付費用戶</span>
            <span class="cohort-value">{{ metrics.paying_customers ?? 0 }}</span>
          </div>
          <div class="cohort-row">
            <span>試用中</span>
            <span class="cohort-value">{{ metrics.trial_customers ?? 0 }}</span>
          </div>
          <div class="cohort-row">
            <span>流失 (churned)</span>
            <span class="cohort-value">{{ metrics.churned_customers ?? 0 }}</span>
          </div>
        </div>

        <div class="card chart-card">
          <h3>MRR 指標</h3>
          <p class="chart-card__hint">以當前 MRR 對應目標區間的條狀圖（示意）。</p>
          <div class="chart-bar">
            <div
              class="chart-bar__fill"
              :style="{ width: `${Math.min(100, (metrics.mrr || 0) / 100000 * 100)}%` }"
            ></div>
          </div>
          <div class="chart-bar__legend">
            <span>0</span>
            <span>100k</span>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.dash-root {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dash-header h2 {
  margin: 0 0 4px;
  font-size: 1.1rem;
}

.dash-header p {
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

.dash-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cards-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.card {
  border-radius: 14px;
  border: 1px solid rgba(30, 64, 175, 0.85);
  background: radial-gradient(circle at top left, rgba(56, 189, 248, 0.16), transparent 55%),
    rgba(15, 23, 42, 0.98);
  padding: 12px 14px;
}

.stat-card__label {
  font-size: 0.8rem;
  color: rgba(148, 163, 184, 0.96);
}

.stat-card__value {
  margin-top: 4px;
  font-size: 1.4rem;
  font-weight: 600;
}

.stat-card__hint {
  margin-top: 4px;
  font-size: 0.78rem;
  color: rgba(148, 163, 184, 0.96);
}

.cohort-card h3,
.chart-card h3 {
  margin: 0 0 6px;
  font-size: 0.9rem;
}

.cohort-row {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
  font-size: 0.86rem;
}

.cohort-value {
  font-weight: 600;
}

.chart-card__hint {
  margin: 0 0 10px;
  font-size: 0.8rem;
  color: rgba(148, 163, 184, 0.96);
}

.chart-bar {
  position: relative;
  height: 16px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.96);
  border: 1px solid rgba(51, 65, 85, 0.9);
  overflow: hidden;
}

.chart-bar__fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #22c55e, #84cc16);
}

.chart-bar__legend {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  font-size: 0.76rem;
  color: rgba(148, 163, 184, 0.96);
}

@media (max-width: 900px) {
  .cards-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
