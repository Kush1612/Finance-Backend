const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../database');

const SAFE_COLS = 'id, name, email, role, status, created_at, updated_at';


function listUsers(req, res) {
  const { role, status, page = 1, limit = 20 } = req.query;
  const db = getDB();

  let where = [];
  let params = [];

  if (role) { where.push('role = ?'); params.push(role); }
  if (status) { where.push('status = ?'); params.push(status); }

  const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const offset = (Math.max(1, +page) - 1) * +limit;

  const total = db.prepare(`SELECT COUNT(*) as c FROM users ${whereClause}`).get(...params).c;
  const users = db.prepare(
    `SELECT ${SAFE_COLS} FROM users ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, +limit, offset);

  res.json({ data: users, pagination: { total, page: +page, limit: +limit, pages: Math.ceil(total / +limit) } });
}


function getUser(req, res) {
  const user = getDB()
    .prepare(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`)
    .get(req.params.id);

  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
}


function updateUser(req, res) {
  const db = getDB();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

 
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return res.status(403).json({ error: 'Cannot modify another user' });
  }

  const { name, email, password, role, status } = req.body;

  
  if ((role || status) && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can change role or status' });
  }

  const updates = [];
  const params = [];

  if (name)   { updates.push('name = ?');   params.push(name); }
  if (email)  { updates.push('email = ?');  params.push(email); }
  if (password) { updates.push('password = ?'); params.push(bcrypt.hashSync(password, 10)); }
  if (role)   { updates.push('role = ?');   params.push(role); }
  if (status) { updates.push('status = ?'); params.push(status); }

  if (!updates.length) return res.status(422).json({ error: 'No fields to update' });

  updates.push('updated_at = datetime(\'now\')');
  params.push(req.params.id);

  db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);

  const updated = db.prepare(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`).get(req.params.id);
  res.json(updated);
}


function deleteUser(req, res) {
  const db = getDB();
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own account' });
  }

  const result = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'User not found' });
  res.json({ message: 'User deleted' });
}

module.exports = { listUsers, getUser, updateUser, deleteUser };
