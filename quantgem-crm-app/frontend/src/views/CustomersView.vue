<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { fetchCustomers, fetchCustomerDetail, createInteraction, buildExportUrl, updateCustomer } from '../api/client.js';

const customers = ref([]);
const total = ref(0);
const limit = ref(30);
const offset = ref(0);
const loadingList = ref(false);
const listError = ref('');

const q = ref('');
const statusFilter = ref('');
const planFilter = ref('');
const subscriptionStatusFilter = ref('');

const selectedId = ref(null);
const detail = ref(null);
const detailLoading = ref(false);
const detailError = ref('');

const editFullName = ref('');
const editPhone = ref('');
const editCrmStatus = ref('');
const editTags = ref([]);
const newTagInput = ref('');
const savingCustomer = ref(false);
const saveCustomerError = ref('');
const saveCustomerSuccess = ref('');

const interactionType = ref('note');
const interactionSubject = ref('');
const interactionContent = ref('');
const interactionSaving = ref(false);
const interactionError = ref('');

const page = computed(() => Math.floor(offset.value / limit.value) + 1);
const totalPages = computed(() => {
  if (!total.value || !limit.value) return 1;
  return Math.max(1, Math.ceil(total.value / limit.value));
});

function changePage(nextPage) {
  if (nextPage < 1 || nextPage > totalPages.value) return;
  offset.value = (nextPage - 1) * limit.value;
  loadCustomers();
}

async function loadCustomers() {
  loadingList.value = true;
  listError.value = '';
  try {
    const data = await fetchCustomers({
      q: q.value,
      status: statusFilter.value,
      plan: planFilter.value,
      subscription_status: subscriptionStatusFilter.value,
      limit: limit.value,
      offset: offset.value,
    });
    customers.value = Array.isArray(data?.items) ? data.items : [];
    total.value = Number(data?.total || 0);
    if (customers.value.length && !selectedId.value) {
      selectCustomer(customers.value[0]);
    }
  } catch (err) {
    console.error(err);
    listError.value = err.message || '讀取顧客列表失敗';
  } finally {
    loadingList.value = false;
  }
}

async function loadDetail(id) {
  if (!id) return;
  detailLoading.value = true;
  detailError.value = '';
  try {
    const data = await fetchCustomerDetail(id);
    detail.value = data;
    const c = data?.customer || null;
    editFullName.value = c?.full_name || '';
    editPhone.value = c?.phone || '';
    editCrmStatus.value = c?.crm_status || '';
    editTags.value = Array.isArray(c?.crm_tags) ? [...c.crm_tags] : [];
  } catch (err) {
    console.error(err);
    detailError.value = err.message || '讀取顧客詳細資料失敗';
  } finally {
    detailLoading.value = false;
  }
}

function selectCustomer(row) {
  if (!row || !row.id) return;
  selectedId.value = row.id;
  loadDetail(row.id);
}

async function saveCustomer() {
  if (!selectedId.value) return;
  savingCustomer.value = true;
  saveCustomerError.value = '';
  saveCustomerSuccess.value = '';
  try {
    const payload = {
      full_name: editFullName.value,
      phone: editPhone.value,
      crm_status: editCrmStatus.value || null,
      crm_tags: editTags.value,
    };
    const customer = await updateCustomer(selectedId.value, payload);
    if (detail.value) {
      detail.value.customer = customer;
    }
    saveCustomerSuccess.value = '顧客資料已更新';
    setTimeout(() => {
      saveCustomerSuccess.value = '';
    }, 2500);
  } catch (err) {
    console.error(err);
    saveCustomerError.value = err.message || '更新顧客資料失敗';
  } finally {
    savingCustomer.value = false;
  }
}

function addTagFromInput() {
  const value = newTagInput.value.trim();
  if (!value) return;
  if (!editTags.value.includes(value)) {
    editTags.value = [...editTags.value, value];
  }
  newTagInput.value = '';
}

function removeTag(tag) {
  editTags.value = editTags.value.filter((t) => t !== tag);
}

async function submitInteraction() {
  if (!selectedId.value) return;
  interactionError.value = '';
  interactionSaving.value = true;
  try {
    const payload = {
      type: interactionType.value || 'note',
      subject: interactionSubject.value || '',
      content: interactionContent.value || '',
    };
    const interaction = await createInteraction(selectedId.value, payload);
    interactionSubject.value = '';
    interactionContent.value = '';
    if (detail.value) {
      const list = Array.isArray(detail.value.interactions) ? detail.value.interactions : [];
      detail.value.interactions = [interaction, ...list];
    }
  } catch (err) {
    console.error(err);
    interactionError.value = err.message || '新增聯繫紀錄失敗';
  } finally {
    interactionSaving.value = false;
  }
}

function exportCsv() {
  const url = buildExportUrl({
    q: q.value,
    status: statusFilter.value,
    plan: planFilter.value,
    subscription_status: subscriptionStatusFilter.value,
  });
  window.open(url, '_blank');
}

onMounted(() => {
  loadCustomers();
});

watch([q, statusFilter, planFilter, subscriptionStatusFilter], () => {
  offset.value = 0;
  loadCustomers();
});

const hasDetail = computed(() => !!detail.value);
const currentCustomer = computed(() => detail.value?.customer || null);
const interactions = computed(() => detail.value?.interactions || []);
const revenue = computed(() => detail.value?.revenue || null);
</script>

<template>
  <div class="customers-root">
    <section class="customers-list">
      <header class="card-header">
        <div>
          <h2>顧客列表</h2>
          <p>搜尋、篩選與瀏覽所有 QuantGem 使用者</p>
        </div>
        <button type="button" class="btn btn-outline" @click="exportCsv">
          <i class="fas fa-download"></i>
          匯出 CSV
        </button>
      </header>

      <div class="filters">
        <div class="filters__row">
          <div class="field field--grow">
            <label>關鍵字搜尋</label>
            <div class="field__input field__input--icon">
              <i class="fas fa-search"></i>
              <input v-model="q" type="text" placeholder="Email / 暱稱 / 姓名" />
            </div>
          </div>
        </div>
        <div class="filters__row">
          <div class="field">
            <label>CRM 狀態</label>
            <select v-model="statusFilter">
              <option value="">全部</option>
              <option value="lead">潛在客戶</option>
              <option value="trial">試用中</option>
              <option value="active">付費用戶</option>
              <option value="churned">流失</option>
            </select>
          </div>
          <div class="field">
            <label>方案</label>
            <select v-model="planFilter">
              <option value="">全部</option>
              <option value="free">Free</option>
              <option value="pro">Pro</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
          <div class="field">
            <label>訂閱狀態</label>
            <select v-model="subscriptionStatusFilter">
              <option value="">全部</option>
              <option value="active">active</option>
              <option value="cancelled">cancelled</option>
              <option value="expired">expired</option>
              <option value="pending">pending</option>
            </select>
          </div>
        </div>
      </div>

      <div class="card list-card" :class="{ 'list-card--loading': loadingList }">
        <div v-if="listError" class="alert alert--error">{{ listError }}</div>
        <div v-else-if="!customers.length && !loadingList" class="empty">尚無顧客資料。</div>
        <table v-else class="table">
          <thead>
            <tr>
              <th>Email</th>
              <th>名稱</th>
              <th>方案</th>
              <th>訂閱狀態</th>
              <th>CRM 狀態</th>
              <th>總營收</th>
              <th>建立時間</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="c in customers"
              :key="c.id"
              :class="{ 'row--active': c.id === selectedId }"
              @click="selectCustomer(c)"
            >
              <td class="cell-email">{{ c.email }}</td>
              <td>{{ c.full_name || c.username || '-' }}</td>
              <td><span class="badge">{{ c.plan || 'free' }}</span></td>
              <td>{{ c.subscription_status || '-' }}</td>
              <td>{{ c.crm_status || '-' }}</td>
              <td>{{ c.total_revenue ?? 0 }}</td>
              <td>{{ c.created_at }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <footer v-if="totalPages > 1" class="pagination">
        <button type="button" class="btn btn-ghost" :disabled="page <= 1" @click="changePage(page - 1)">
          上一頁
        </button>
        <span class="pagination__info">第 {{ page }} / {{ totalPages }} 頁，共 {{ total }} 筆</span>
        <button type="button" class="btn btn-ghost" :disabled="page >= totalPages" @click="changePage(page + 1)">
          下一頁
        </button>
      </footer>
    </section>

    <section class="customers-detail">
      <div v-if="detailLoading" class="card detail-card detail-card--loading">載入中…</div>
      <div v-else-if="detailError" class="card detail-card">
        <div class="alert alert--error">{{ detailError }}</div>
      </div>
      <div v-else-if="!hasDetail" class="card detail-card">
        <div class="empty">請先在左側選擇一位顧客。</div>
      </div>
      <div v-else class="card detail-card">
        <header class="detail-header">
          <div>
            <h2>{{ currentCustomer?.email }}</h2>
            <p>
              <span v-if="currentCustomer?.full_name">{{ currentCustomer.full_name }}</span>
              <span v-if="currentCustomer?.username && currentCustomer?.full_name"> · </span>
              <span v-if="currentCustomer?.username">{{ currentCustomer.username }}</span>
            </p>
            <div class="detail-tags">
              <span class="chip">{{ currentCustomer?.plan || 'free' }}</span>
              <span v-if="currentCustomer?.subscription_status" class="chip chip--soft">
                {{ currentCustomer.subscription_status }}
              </span>
              <span v-if="currentCustomer?.crm_status" class="chip chip--accent">
                {{ currentCustomer.crm_status }}
              </span>
              <span v-if="currentCustomer?.email_verified" class="chip chip--success">
                <i class="fas fa-check-circle"></i>
                已驗證 Email
              </span>
            </div>
          </div>
          <div class="detail-metrics" v-if="revenue">
            <div class="metric">
              <div class="metric__label">總營收</div>
              <div class="metric__value">{{ revenue.total_revenue ?? 0 }}</div>
            </div>
            <div class="metric">
              <div class="metric__label">完成付款次數</div>
              <div class="metric__value">{{ revenue.completed_payments ?? 0 }}</div>
            </div>
          </div>
        </header>

        <div class="detail-body">
          <section class="detail-column">
            <h3>聯繫紀錄</h3>
            <div v-if="!interactions.length" class="empty">尚無聯繫紀錄。</div>
            <ul v-else class="interactions">
              <li v-for="item in interactions" :key="item.id" class="interaction">
                <div class="interaction__header">
                  <span class="chip chip--soft">{{ item.type }}</span>
                  <span class="interaction__time">{{ item.occurred_at }}</span>
                </div>
                <div v-if="item.subject" class="interaction__subject">{{ item.subject }}</div>
                <div v-if="item.content" class="interaction__content">{{ item.content }}</div>
              </li>
            </ul>
          </section>

          <section class="detail-column">
            <h3>顧客資料 / CRM 狀態</h3>
            <div v-if="saveCustomerError" class="alert alert--error">{{ saveCustomerError }}</div>
            <div v-if="saveCustomerSuccess" class="alert alert--success">{{ saveCustomerSuccess }}</div>
            <div class="field">
              <label>姓名</label>
              <input v-model="editFullName" type="text" />
            </div>
            <div class="field">
              <label>電話</label>
              <input v-model="editPhone" type="text" />
            </div>
            <div class="field">
              <label>CRM 狀態</label>
              <select v-model="editCrmStatus">
                <option value="">未指定</option>
                <option value="lead">潛在客戶</option>
                <option value="trial">試用中</option>
                <option value="active">付費用戶</option>
                <option value="churned">流失</option>
              </select>
            </div>
            <div class="field">
              <label>標籤</label>
              <div class="tags-row">
                <span v-for="tag in editTags" :key="tag" class="chip chip--soft tag-chip">
                  <span>{{ tag }}</span>
                  <button type="button" class="tag-chip__close" @click="removeTag(tag)">
                    <i class="fas fa-times"></i>
                  </button>
                </span>
              </div>
              <div class="field__input field__input--icon">
                <i class="fas fa-tag"></i>
                <input
                  v-model="newTagInput"
                  type="text"
                  placeholder="輸入標籤後按 Enter 新增"
                  @keyup.enter.prevent="addTagFromInput"
                />
              </div>
            </div>
            <div class="actions actions--space">
              <button
                type="button"
                class="btn btn-primary"
                :disabled="savingCustomer"
                @click="saveCustomer"
              >
                <span v-if="savingCustomer">
                  <i class="fas fa-spinner fa-spin"></i> 儲存中...
                </span>
                <span v-else>
                  <i class="fas fa-save"></i> 儲存顧客資料
                </span>
              </button>
            </div>

            <h3 style="margin-top: 12px;">新增聯繫紀錄</h3>
            <h3>新增聯繫紀錄</h3>
            <div v-if="interactionError" class="alert alert--error">{{ interactionError }}</div>
            <div class="field">
              <label>類型</label>
              <select v-model="interactionType">
                <option value="note">備註</option>
                <option value="call">電話</option>
                <option value="email">Email</option>
                <option value="line">LINE</option>
                <option value="meeting">會議</option>
              </select>
            </div>
            <div class="field">
              <label>主旨</label>
              <input v-model="interactionSubject" type="text" />
            </div>
            <div class="field">
              <label>內容</label>
              <textarea v-model="interactionContent" rows="4" />
            </div>
            <div class="actions">
              <button
                type="button"
                class="btn btn-primary"
                :disabled="interactionSaving || !interactionType"
                @click="submitInteraction"
              >
                <span v-if="interactionSaving">
                  <i class="fas fa-spinner fa-spin"></i> 儲存中...
                </span>
                <span v-else>
                  <i class="fas fa-plus"></i> 儲存紀錄
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.customers-root {
  display: grid;
  grid-template-columns: minmax(340px, 560px) minmax(0, 1fr);
  gap: 14px;
  align-items: stretch;
}

.card {
  border-radius: 14px;
  border: 1px solid rgba(30, 64, 175, 0.9);
  background: radial-gradient(circle at top left, rgba(56, 189, 248, 0.12), transparent 55%),
    radial-gradient(circle at bottom right, rgba(129, 140, 248, 0.16), transparent 55%),
    rgba(15, 23, 42, 0.97);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.85);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.card-header h2 {
  margin: 0;
  font-size: 1rem;
}

.card-header p {
  margin: 2px 0 0;
  font-size: 0.82rem;
  color: rgba(148, 163, 184, 0.95);
}

.customers-list {
  display: flex;
  flex-direction: column;
}

.filters {
  margin-bottom: 8px;
}

.filters__row {
  display: flex;
  gap: 8px;
  margin-bottom: 6px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.82rem;
}

.field--grow {
  flex: 1;
}

.field label {
  color: rgba(148, 163, 184, 0.95);
}

.field__input {
  display: flex;
  align-items: center;
  border-radius: 9px;
  border: 1px solid rgba(51, 65, 85, 0.9);
  background: rgba(15, 23, 42, 0.96);
  padding: 4px 8px;
}

.field__input--icon i {
  margin-right: 6px;
  color: rgba(148, 163, 184, 0.9);
}

.field__input input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  color: #e5e7eb;
  font-size: 0.86rem;
}

.field input,
.field select,
.field textarea {
  border-radius: 9px;
  border: 1px solid rgba(51, 65, 85, 0.9);
  background: rgba(15, 23, 42, 0.96);
  padding: 6px 8px;
  color: #e5e7eb;
  font-size: 0.86rem;
}

.field textarea {
  resize: vertical;
}

.list-card {
  padding: 10px 0;
  position: relative;
}

.list-card--loading::after {
  content: '載入中...';
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(15, 23, 42, 0.9);
  font-size: 0.9rem;
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;
}

.table thead {
  background: rgba(15, 23, 42, 0.98);
}

.table th,
.table td {
  padding: 6px 10px;
  border-bottom: 1px solid rgba(30, 64, 175, 0.7);
}

.table th {
  text-align: left;
  color: rgba(148, 163, 184, 0.98);
  font-weight: 500;
}

.table tr:last-child td {
  border-bottom: none;
}

.row--active {
  background: rgba(30, 64, 175, 0.8);
}

.row--active td {
  border-bottom-color: rgba(59, 130, 246, 0.9);
}

.cell-email {
  max-width: 220px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.badge {
  display: inline-flex;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(30, 64, 175, 0.9);
  font-size: 0.72rem;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
}

.pagination__info {
  font-size: 0.8rem;
  color: rgba(148, 163, 184, 0.95);
}

.customers-detail {
  min-width: 0;
}

.detail-card {
  padding: 10px 12px;
  min-height: 260px;
}

.detail-card--loading {
  display: grid;
  place-items: center;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid rgba(30, 64, 175, 0.8);
  padding-bottom: 8px;
  margin-bottom: 8px;
}

.detail-header h2 {
  margin: 0;
  font-size: 0.98rem;
}

.detail-header p {
  margin: 2px 0 0;
  font-size: 0.8rem;
  color: rgba(148, 163, 184, 0.95);
}

.detail-tags {
  margin-top: 4px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.74rem;
  background: rgba(30, 64, 175, 0.9);
}

.chip--soft {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.8);
}

.chip--accent {
  background: rgba(236, 72, 153, 0.9);
}

.chip--success {
  background: rgba(22, 163, 74, 0.9);
}

.detail-metrics {
  display: flex;
  gap: 10px;
}

.metric {
  text-align: right;
}

.metric__label {
  font-size: 0.78rem;
  color: rgba(148, 163, 184, 0.95);
}

.metric__value {
  font-size: 1rem;
  font-weight: 600;
}

.detail-body {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 10px;
}

.detail-column h3 {
  margin: 0 0 6px;
  font-size: 0.9rem;
}

.interactions {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 260px;
  overflow-y: auto;
}

.interaction {
  padding: 6px 0;
  border-bottom: 1px solid rgba(30, 64, 175, 0.6);
}

.interaction:last-child {
  border-bottom: none;
}

.interaction__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2px;
}

.interaction__time {
  font-size: 0.76rem;
  color: rgba(148, 163, 184, 0.95);
}

.interaction__subject {
  font-size: 0.86rem;
  font-weight: 500;
}

.interaction__content {
  font-size: 0.82rem;
  color: #cbd5f5;
}

.alert {
  padding: 6px 8px;
  border-radius: 9px;
  font-size: 0.82rem;
}

.alert--error {
  background: rgba(127, 29, 29, 0.9);
  color: #fee2e2;
}

.alert--success {
  background: rgba(21, 128, 61, 0.9);
  color: #bbf7d0;
}

.empty {
  padding: 10px;
  font-size: 0.84rem;
  color: rgba(148, 163, 184, 0.95);
}

.btn {
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.8);
  background: rgba(15, 23, 42, 0.95);
  color: #e5e7eb;
  padding: 5px 11px;
  font-size: 0.82rem;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.btn-primary {
  border-color: rgba(59, 130, 246, 0.95);
  background: linear-gradient(135deg, #38bdf8, #6366f1);
  color: #0b1120;
}

.btn-ghost {
  background: transparent;
}

.btn-outline {
  background: transparent;
}

.actions {
  margin-top: 6px;
  display: flex;
  justify-content: flex-end;
}

.actions--space {
  justify-content: space-between;
}

.tags-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 4px;
}

.tag-chip {
  padding-right: 4px;
}

.tag-chip__close {
  margin-left: 4px;
  border: none;
  background: transparent;
  color: rgba(148, 163, 184, 0.96);
  cursor: pointer;
}

@media (max-width: 1100px) {
  .customers-root {
    grid-template-columns: minmax(0, 1fr);
  }

  .customers-detail {
    order: -1;
  }
}
</style>
