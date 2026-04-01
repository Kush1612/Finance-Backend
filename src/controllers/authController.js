const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../database');
const { generateToken } = require('../middleware/auth');


function login(req, res) {
  const { email, password } = req.body;
  const user = getDB()
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(email);

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (user.status !== 'active') {
    return res.status(403).json({ error: 'Account is inactive' });
  }

  const token = generateToken(user.id);
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
}


function register(req, res) {
  const { name, email, password, role } = req.body;
  const db = getDB();

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ error: 'Email already registered' });

  const hash = bcrypt.hashSync(password, 10);
  const id = uuidv4();

  db.prepare(`
    INSERT INTO users (id, name, email, password, role)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, name, email, hash, role || 'viewer');

  res.status(201).json({ id, name, email, role: role || 'viewer' });
}

module.exports = { login, register };
