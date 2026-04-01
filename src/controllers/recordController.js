const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../database');


function listRecords(req, res) {
  const { type, category, date_from, date_to, page = 1, limit = 20 } = req.query;
  const db = getDB();

  const where = ['deleted_at IS NULL'];
  const params = [];

  if (type)      { where.push('type = ?');       params.push(type); }
  if (category)  { where.push('category = ?');   params.push(category); }
  if (date_from) { where.push('date >= ?');       params.push(date_from); }
  if (date_to)   { where.push('date <= ?');       params.push(date_to); }

  const whereClause = 'WHERE ' + where.join(' AND ');
  const offset = (Math.max(1, +page) - 1) * +limit;

  const total = db.prepare(`SELECT COUNT(*) as c FROM financial_records ${whereClause}`)
    .get(...params).c;

  const records = db.prepare(
    `SELECT r.*, u.name as created_by_name
     FROM financial_records r
     JOIN users u ON r.created_by = u.id
     ${whereClause}
     ORDER BY r.date DESC, r.created_at DESC
     LIMIT ? OFFSET ?`
  ).all(...params, +limit, offset);

  res.json({ data: records, pagination: { total, page: +page, limit: +limit, pages: Math.ceil(total / +limit) } });
}


function getRecord(req, res) {
  const record = getDB().prepare(
    `SELECT r.*, u.name as created_by_name
     FROM financial_records r
     JOIN users u ON r.created_by = u.id
     WHERE r.id = ? AND r.deleted_at IS NULL`
  ).get(req.params.id);

  if (!record) return res.status(404).json({ error: 'Record not found' });
  res.json(record);
}


function createRecord(req, res) {
  const { amount, type, category, date, notes } = req.body;
  const id = uuidv4();

  getDB().prepare(`
    INSERT INTO financial_records (id, amount, type, category, date, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, amount, type, category, date, notes || null, req.user.id);

  const record = getDB().prepare('SELECT * FROM financial_records WHERE id = ?').get(id);
  res.status(201).json(record);
}


function updateRecord(req, res) {
  const db = getDB();
  const record = db.prepare('SELECT * FROM financial_records WHERE id = ? AND deleted_at IS NULL').get(req.params.id);
  if (!record) return res.status(404).json({ error: 'Record not found' });

  const { amount, type, category, date, notes } = req.body;
  const updates = [];
  const params = [];

  if (amount !== undefined) { updates.push('amount = ?');   params.push(amount); }
  if (type)                 { updates.push('type = ?');     params.push(type); }
  if (category)             { updates.push('category = ?'); params.push(category); }
  if (date)                 { updates.push('date = ?');     params.push(date); }
  if (notes !== undefined)  { updates.push('notes = ?');    params.push(notes); }

  if (!updates.length) return res.status(422).json({ error: 'No fields to update' });

  updates.push('updated_at = datetime(\'now\')');
  params.push(req.params.id);

  db.prepare(`UPDATE financial_records SET ${updates.join(', ')} WHERE id = ?`).run(...params);

  res.json(db.prepare('SELECT * FROM financial_records WHERE id = ?').get(req.params.id));
}


function deleteRecord(req, res) {
  const db = getDB();
  const record = db.prepare('SELECT * FROM financial_records WHERE id = ? AND deleted_at IS NULL').get(req.params.id);
  if (!record) return res.status(404).json({ error: 'Record not found' });

  db.prepare(`UPDATE financial_records SET deleted_at = datetime('now') WHERE id = ?`).run(req.params.id);
  res.json({ message: 'Record soft-deleted' });
}

module.exports = { listRecords, getRecord, createRecord, updateRecord, deleteRecord };
