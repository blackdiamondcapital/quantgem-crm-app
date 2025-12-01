import express from 'express';
import { pool } from '../pool.js';

const router = express.Router();

function parsePagination(query, defaultLimit = 50, maxLimit = 200) {
  let limit = Number.parseInt(query.limit, 10);
  if (!Number.isFinite(limit) || limit <= 0) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;
  let offset = Number.parseInt(query.offset, 10);
  if (!Number.isFinite(offset) || offset < 0) offset = 0;
  return { limit, offset };
}

function buildCustomerWhereClause(query) {
  const conditions = [];
  const values = [];

  if (query.q) {
    const value = `%${String(query.q).trim()}%`;
    values.push(value);
    const idx = values.length;
    conditions.push(`(u.email ILIKE $${idx} OR u.username ILIKE $${idx} OR u.full_name ILIKE $${idx})`);
  }

  if (query.status) {
    values.push(String(query.status));
    const idx = values.length;
    conditions.push(`u.crm_status = $${idx}`);
  }

  if (query.plan) {
    values.push(String(query.plan));
    const idx = values.length;
    conditions.push(`u.plan = $${idx}`);
  }

  if (query.subscription_status) {
    values.push(String(query.subscription_status));
    const idx = values.length;
    conditions.push(`u.subscription_status = $${idx}`);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereSql, values };
}

function escapeCsvValue(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

// 顧客列表
router.get('/customers', async (req, res) => {
  const client = await pool.connect();
  try {
    const { whereSql, values } = buildCustomerWhereClause(req.query);
    const { limit, offset } = parsePagination(req.query);

    const countResult = await client.query(
      `SELECT COUNT(*) AS cnt FROM users u ${whereSql}`,
      values
    );
    const total = Number(countResult.rows[0]?.cnt || 0);

    const limitIndex = values.length + 1;
    const offsetIndex = values.length + 2;
    const params = [...values, limit, offset];

    const listSql = `
      SELECT
        u.id,
        u.email,
        u.username,
        u.full_name,
        u.plan,
        u.subscription_status,
        u.subscription_end_date,
        u.trial_end_date,
        u.email_verified,
        u.is_active,
        u.created_at,
        u.crm_status,
        u.crm_tags,
        COALESCE((
          SELECT COUNT(*) FROM subscriptions s
          WHERE s.user_id = u.id AND s.status = 'active'
        ), 0) AS active_subscriptions,
        COALESCE((
          SELECT SUM(CASE WHEN p.status = 'completed' THEN p.amount ELSE 0 END)
          FROM payments p
          WHERE p.user_id = u.id
        ), 0) AS total_revenue,
        (
          SELECT MAX(p.paid_at)
          FROM payments p
          WHERE p.user_id = u.id AND p.status = 'completed'
        ) AS last_payment_at
      FROM users u
      ${whereSql}
      ORDER BY u.created_at DESC
      LIMIT $${limitIndex} OFFSET $${offsetIndex}
    `;

    const listResult = await client.query(listSql, params);

    res.json({
      success: true,
      data: {
        items: listResult.rows,
        total,
        limit,
        offset,
      },
    });
  } catch (error) {
    console.error('[CRM] customers list error:', error);
    res.status(500).json({ success: false, message: '讀取顧客列表失敗' });
  } finally {
    client.release();
  }
});

// 顧客詳細
router.get('/customers/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: '無效的顧客 ID' });
    }

    const userResult = await client.query(
      `SELECT
        u.id,
        u.email,
        u.username,
        u.full_name,
        u.plan,
        u.subscription_status,
        u.subscription_start_date,
        u.subscription_end_date,
        u.trial_used,
        u.trial_end_date,
        u.email_verified,
        u.is_active,
        u.phone,
        u.avatar_url,
        u.created_at,
        u.last_login_at,
        u.crm_status,
        u.crm_tags
      FROM users u
      WHERE u.id = $1`,
      [id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: '顧客不存在' });
    }

    const customer = userResult.rows[0];

    const subsResult = await client.query(
      `SELECT id, plan, status, amount, currency, start_date, end_date, next_billing_date
       FROM subscriptions
       WHERE user_id = $1
       ORDER BY start_date DESC`,
      [id]
    );

    const paymentsResult = await client.query(
      `SELECT id, amount, currency, payment_method, payment_gateway, status, paid_at, created_at
       FROM payments
       WHERE user_id = $1
       ORDER BY COALESCE(paid_at, created_at) DESC`,
      [id]
    );

    const interactionsResult = await client.query(
      `SELECT id, user_id, created_by, type, subject, content, occurred_at, created_at
       FROM crm_interactions
       WHERE user_id = $1
       ORDER BY occurred_at DESC
       LIMIT 100`,
      [id]
    );

    const revenueResult = await client.query(
      `SELECT
         COALESCE(SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END), 0) AS total_revenue,
         COUNT(*) FILTER (WHERE status = 'completed') AS completed_payments
       FROM payments
       WHERE user_id = $1`,
      [id]
    );

    const revenue = revenueResult.rows[0] || { total_revenue: 0, completed_payments: 0 };

    res.json({
      success: true,
      data: {
        customer,
        subscriptions: subsResult.rows,
        payments: paymentsResult.rows,
        interactions: interactionsResult.rows,
        revenue,
      },
    });
  } catch (error) {
    console.error('[CRM] customer detail error:', error);
    res.status(500).json({ success: false, message: '讀取顧客詳細資料失敗' });
  } finally {
    client.release();
  }
});

// 更新顧客基本資料 / CRM 狀態
router.put('/customers/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: '無效的顧客 ID' });
    }

    const full_name = req.body.full_name === undefined ? undefined : String(req.body.full_name || '').trim();
    const phone = req.body.phone === undefined ? undefined : String(req.body.phone || '').trim();
    const crm_status = req.body.crm_status === undefined ? undefined : String(req.body.crm_status || '').trim();
    let crm_tags = req.body.crm_tags;

    if (crm_tags !== undefined) {
      if (Array.isArray(crm_tags)) {
        crm_tags = crm_tags.map((t) => String(t || '').trim()).filter((t) => t);
      } else if (typeof crm_tags === 'string') {
        crm_tags = crm_tags
          .split(',')
          .map((t) => t.trim())
          .filter((t) => t);
      } else {
        crm_tags = null;
      }
    }

    const fields = [];
    const values = [];

    if (full_name !== undefined) {
      values.push(full_name || null);
      fields.push(`full_name = $${values.length}`);
    }
    if (phone !== undefined) {
      values.push(phone || null);
      fields.push(`phone = $${values.length}`);
    }
    if (crm_status !== undefined) {
      values.push(crm_status || null);
      fields.push(`crm_status = $${values.length}`);
    }
    if (crm_tags !== undefined) {
      values.push(crm_tags || null);
      fields.push(`crm_tags = $${values.length}`);
    }

    if (!fields.length) {
      return res.status(400).json({ success: false, message: '沒有可更新的欄位' });
    }

    values.push(id);
    const idIndex = values.length;

    const sql = `
      UPDATE users
      SET ${fields.join(', ')}, updated_at = NOW()
      WHERE id = $${idIndex}
      RETURNING id, email, username, full_name, phone, plan, subscription_status, crm_status, crm_tags
    `;

    const result = await client.query(sql, values);

    res.json({
      success: true,
      message: '顧客資料已更新',
      data: { customer: result.rows[0] },
    });
  } catch (error) {
    console.error('[CRM] update customer error:', error);
    res.status(500).json({ success: false, message: '更新顧客資料失敗' });
  } finally {
    client.release();
  }
});

// 顧客的聯繫紀錄列表
router.get('/customers/:id/interactions', async (req, res) => {
  const client = await pool.connect();
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: '無效的顧客 ID' });
    }

    const { limit, offset } = parsePagination(req.query, 50, 500);

    const countResult = await client.query(
      'SELECT COUNT(*) AS cnt FROM crm_interactions WHERE user_id = $1',
      [id]
    );
    const total = Number(countResult.rows[0]?.cnt || 0);

    const result = await client.query(
      `SELECT id, user_id, created_by, type, subject, content, occurred_at, created_at
       FROM crm_interactions
       WHERE user_id = $1
       ORDER BY occurred_at DESC
       LIMIT $2 OFFSET $3`,
      [id, limit, offset]
    );

    res.json({
      success: true,
      data: {
        items: result.rows,
        total,
        limit,
        offset,
      },
    });
  } catch (error) {
    console.error('[CRM] interactions list error:', error);
    res.status(500).json({ success: false, message: '讀取聯繫紀錄失敗' });
  } finally {
    client.release();
  }
});

// 新增聯繫紀錄
router.post('/customers/:id/interactions', async (req, res) => {
  const client = await pool.connect();
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: '無效的顧客 ID' });
    }

    const type = typeof req.body.type === 'string' ? req.body.type.trim() : '';
    if (!type) {
      return res.status(400).json({ success: false, message: '請提供聯繫類型' });
    }

    const subject = typeof req.body.subject === 'string' ? req.body.subject.trim() : null;
    const content = typeof req.body.content === 'string' ? req.body.content.trim() : null;

    let occurredAt = req.body.occurred_at;
    if (occurredAt) {
      const d = new Date(occurredAt);
      if (!d || Number.isNaN(d.getTime())) {
        return res.status(400).json({ success: false, message: '發生時間格式無效' });
      }
      occurredAt = d;
    } else {
      occurredAt = new Date();
    }

    const result = await client.query(
      `INSERT INTO crm_interactions (user_id, created_by, type, subject, content, occurred_at)
       VALUES ($1, NULL, $2, $3, $4, $5)
       RETURNING id, user_id, created_by, type, subject, content, occurred_at, created_at`,
      [id, type, subject, content, occurredAt]
    );

    res.status(201).json({
      success: true,
      message: '聯繫紀錄已新增',
      data: { interaction: result.rows[0] },
    });
  } catch (error) {
    console.error('[CRM] create interaction error:', error);
    res.status(500).json({ success: false, message: '新增聯繫紀錄失敗' });
  } finally {
    client.release();
  }
});

// 匯出顧客清單 CSV
router.get('/customers/export', async (req, res) => {
  const client = await pool.connect();
  try {
    const { whereSql, values } = buildCustomerWhereClause(req.query);

    const sql = `
      SELECT
        u.id,
        u.email,
        u.username,
        u.full_name,
        u.plan,
        u.subscription_status,
        u.subscription_end_date,
        u.trial_end_date,
        u.email_verified,
        u.is_active,
        u.created_at,
        u.crm_status,
        COALESCE((
          SELECT COUNT(*) FROM subscriptions s
          WHERE s.user_id = u.id AND s.status = 'active'
        ), 0) AS active_subscriptions,
        COALESCE((
          SELECT SUM(CASE WHEN p.status = 'completed' THEN p.amount ELSE 0 END)
          FROM payments p
          WHERE p.user_id = u.id
        ), 0) AS total_revenue,
        (
          SELECT MAX(p.paid_at)
          FROM payments p
          WHERE p.user_id = u.id AND p.status = 'completed'
        ) AS last_payment_at
      FROM users u
      ${whereSql}
      ORDER BY u.created_at DESC
      LIMIT 2000
    `;

    const result = await client.query(sql, values);
    const rows = result.rows || [];

    const header = [
      'id',
      'email',
      'username',
      'full_name',
      'plan',
      'subscription_status',
      'subscription_end_date',
      'trial_end_date',
      'email_verified',
      'is_active',
      'created_at',
      'crm_status',
      'active_subscriptions',
      'total_revenue',
      'last_payment_at',
    ];

    const lines = [];
    lines.push(header.map(escapeCsvValue).join(','));

    for (const row of rows) {
      const valuesLine = [
        row.id,
        row.email,
        row.username,
        row.full_name,
        row.plan,
        row.subscription_status,
        row.subscription_end_date,
        row.trial_end_date,
        row.email_verified,
        row.is_active,
        row.created_at,
        row.crm_status,
        row.active_subscriptions,
        row.total_revenue,
        row.last_payment_at,
      ].map(escapeCsvValue);
      lines.push(valuesLine.join(','));
    }

    const csv = lines.join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="crm_customers.csv"');
    res.send(csv);
  } catch (error) {
    console.error('[CRM] export customers error:', error);
    res.status(500).json({ success: false, message: '匯出顧客資料失敗' });
  } finally {
    client.release();
  }
});

// CRM 總覽指標
router.get('/metrics', async (_req, res) => {
  const client = await pool.connect();
  try {
    const [totalUsers, payingUsers, trialUsers, churnedUsers, activeSubs] = await Promise.all([
      client.query('SELECT COUNT(*) AS cnt FROM users'),
      client.query("SELECT COUNT(*) AS cnt FROM users WHERE subscription_status = 'active'"),
      client.query("SELECT COUNT(*) AS cnt FROM users WHERE crm_status = 'trial'"),
      client.query("SELECT COUNT(*) AS cnt FROM users WHERE crm_status = 'churned'"),
      client.query("SELECT COALESCE(SUM(amount), 0) AS mrr FROM subscriptions WHERE status = 'active'"),
    ]);

    const totalCustomers = Number(totalUsers.rows[0]?.cnt || 0);
    const payingCustomers = Number(payingUsers.rows[0]?.cnt || 0);
    const trialCustomers = Number(trialUsers.rows[0]?.cnt || 0);
    const churnedCustomers = Number(churnedUsers.rows[0]?.cnt || 0);
    const mrr = Number(activeSubs.rows[0]?.mrr || 0);

    const conversionRate = totalCustomers > 0 ? payingCustomers / totalCustomers : 0;

    res.json({
      success: true,
      data: {
        total_customers: totalCustomers,
        paying_customers: payingCustomers,
        trial_customers: trialCustomers,
        churned_customers: churnedCustomers,
        mrr,
        conversion_rate: conversionRate,
      },
    });
  } catch (error) {
    console.error('[CRM] metrics error:', error);
    res.status(500).json({ success: false, message: '讀取 CRM 指標失敗' });
  } finally {
    client.release();
  }
});

// 系統設定：讀取基本環境資訊
router.get('/config', async (_req, res) => {
  const client = await pool.connect();
  try {
    const dbInfo = await client.query('SELECT current_database() AS db_name');
    const dbName = dbInfo.rows[0]?.db_name || null;

    const port = Number(process.env.PORT || 4000);
    const host = process.env.CRM_PUBLIC_HOST || 'http://localhost';
    const apiBase = `${host}:${port}/api/crm`;

    res.json({
      success: true,
      data: {
        api_base: apiBase,
        db: {
          host: process.env.DB_HOST || 'localhost',
          port: Number(process.env.DB_PORT || 5432),
          name: dbName,
        },
        env: {
          node_env: process.env.NODE_ENV || 'development',
        },
      },
    });
  } catch (error) {
    console.error('[CRM] config error:', error);
    res.status(500).json({ success: false, message: '讀取系統設定失敗' });
  } finally {
    client.release();
  }
});

export default router;
