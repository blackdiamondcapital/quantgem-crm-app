# QuantGem CRM (獨立後端專案)

這是一個獨立的顧客關係管理 (CRM) 後端專案，專門用來管理 QuantGem 使用者：

- 顧客列表（搜尋 / 篩選 / 分頁）
- 顧客詳細資料（基本資料 + 訂閱 + 付款 + 聯繫紀錄）
- 聯繫紀錄新增 / 查詢
- 顧客列表匯出 CSV

預設直接共用原本 QuantGem 的 PostgreSQL 資料庫（`users / subscriptions / payments / crm_interactions`）。

> **注意**：目前這個專案只有後端 API（沒有前端頁面），適合：
> - 用 Postman / Thunder Client 測試
> - 之後再另外做一個 CRM 管理前端來串接

---

## 1. 安裝與啟動

```bash
cd /Users/liangfuting/CascadeProjects/quantgem-crm

# 安裝套件
npm install

# 建立自己的 .env
cp .env.example .env
# 然後編輯 .env，填入正確的 DB 帳號密碼

# 開發模式啟動（自動重啟）
npm run dev

# 或正式啟動
npm start
```

啟動後預設會在：

- `http://localhost:4000/health`
- `http://localhost:4000/api/crm/...`

---

## 2. 需要的資料表

這個專案預期資料庫中已存在以下表格（可直接使用你原本 QuantGem 的 DB）：

- `users`（已包含欄位：`crm_status VARCHAR(50)`, `crm_tags TEXT[]`）
- `subscriptions`
- `payments`
- `crm_interactions`

如果還沒加上 CRM 相關欄位 / 表，可以在原本專案的 DB 上執行類似：

```sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS crm_status VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS crm_tags TEXT[];

CREATE TABLE IF NOT EXISTS crm_interactions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  type VARCHAR(50) NOT NULL,
  subject VARCHAR(255),
  content TEXT,
  occurred_at TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 3. 主要 API 說明

### 3.1 顧客列表

`GET /api/crm/customers`

查詢參數：

- `q`: 文字搜尋（email / username / full_name）
- `status`: `crm_status`（例如：`lead`, `trial`, `active`, `churned`）
- `plan`: 方案（`free`, `pro`, `enterprise`）
- `subscription_status`: `active`, `cancelled`, `expired`, `pending`
- `limit`, `offset`: 分頁

回應：

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "email": "user@example.com",
        "username": "user1",
        "full_name": "User 1",
        "plan": "free",
        "subscription_status": "inactive",
        "subscription_end_date": null,
        "trial_end_date": null,
        "email_verified": true,
        "is_active": true,
        "created_at": "2024-01-01T00:00:00.000Z",
        "crm_status": "lead",
        "crm_tags": ["tag1", "tag2"],
        "active_subscriptions": 0,
        "total_revenue": 0,
        "last_payment_at": null
      }
    ],
    "total": 1,
    "limit": 50,
    "offset": 0
  }
}
```

### 3.2 顧客詳細

`GET /api/crm/customers/:id`

回應包含：

- `customer`: 單一顧客資料
- `subscriptions`: 該顧客的訂閱紀錄
- `payments`: 付款紀錄
- `interactions`: 聯繫紀錄（最多 100 筆）
- `revenue`: 總營收 / 完成付款次數

### 3.3 更新顧客資料 / CRM 狀態

`PUT /api/crm/customers/:id`

Body 可帶：

```json
{
  "full_name": "新姓名",
  "phone": "0912-345-678",
  "crm_status": "active",
  "crm_tags": ["VIP", "HighValue"]
}
```

### 3.4 聯繫紀錄列表

`GET /api/crm/customers/:id/interactions`

查詢參數：`limit`, `offset`

### 3.5 新增聯繫紀錄

`POST /api/crm/customers/:id/interactions`

```json
{
  "type": "call",          // 必填: note / call / email / line / meeting...
  "subject": "電話聯繫備忘",
  "content": "與客戶確認方案細節",
  "occurred_at": "2024-01-01T10:00:00.000Z"  // 選填，預設為現在時間
}
```

### 3.6 匯出顧客 CSV

`GET /api/crm/customers/export`

- 支援與 `/customers` 相同的查詢參數
- 回傳 `text/csv` 檔案（最多 2000 筆）

---

## 4. 後續可以怎麼擴充

- 加上 JWT / API Key 保護（目前預設不做身份驗證，僅適合內部環境使用）。
- 新增一個獨立的 Vue 3 / React 管理後台，專門串這個 CRM API。
- 增加更多欄位：例如業務負責人、來源管道 (source)、成交機會 (deals) 等。
