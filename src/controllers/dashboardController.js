const { getDB } = require('../database');


function summary(req, res) {
  const db = getDB();
  const base = "FROM financial_records WHERE deleted_at IS NULL";

  const totalIncome = db.prepare(
    `SELECT COALESCE(SUM(amount), 0) as value ${base} AND type = 'income'`
  ).get().value;

  const totalExpenses = db.prepare(
    `SELECT COALESCE(SUM(amount), 0) as value ${base} AND type = 'expense'`
  ).get().value;

  const recordCount = db.prepare(
    `SELECT COUNT(*) as value ${base}`
  ).get().value;

  res.json({
    total_income: totalIncome,
    total_expenses: totalExpenses,
    net_balance: totalIncome - totalExpenses,
    record_count: recordCount
  });
}


function byCategory(req, res) {
  const { type } = req.query;
  const db = getDB();

  let whereExtra = '';
  const params = [];
  if (type) { whereExtra = 'AND type = ?'; params.push(type); }

  const rows = db.prepare(`
    SELECT category, type,
           SUM(amount) as total,
           COUNT(*) as count
    FROM financial_records
    WHERE deleted_at IS NULL ${whereExtra}
    GROUP BY category, type
    ORDER BY total DESC
  `).all(...params);

  res.json(rows);
}

function trends(req, res) {
  const { period = 'monthly', months = 6 } = req.query;
  const db = getDB();

  const format = period === 'weekly' ? '%Y-W%W' : '%Y-%m';
  const cutoff = period === 'weekly'
    ? `datetime('now', '-${+months * 4} weeks')`
    : `datetime('now', '-${+months} months')`;

  const rows = db.prepare(`
    SELECT
      strftime('${format}', date) as period,
      type,
      SUM(amount) as total,
      COUNT(*) as count
    FROM financial_records
    WHERE deleted_at IS NULL
      AND date >= ${cutoff}
    GROUP BY period, type
    ORDER BY period ASC
  `).all();

  res.json(rows);
}


function recentActivity(req, res) {
  const limit = Math.min(50, Math.max(1, +(req.query.limit || 10)));
  const db = getDB();

  const rows = db.prepare(`
    SELECT r.id, r.amount, r.type, r.category, r.date, r.notes,
           u.name as created_by_name, r.created_at
    FROM financial_records r
    JOIN users u ON r.created_by = u.id
    WHERE r.deleted_at IS NULL
    ORDER BY r.created_at DESC
    LIMIT ?
  `).all(limit);

  res.json(rows);
}

module.exports = { summary, byCategory, trends, recentActivity };
