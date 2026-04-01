
const { getDB } = require('../src/database');
const { v4: uuidv4 } = require('uuid');

const CATEGORIES = ['Salary', 'Rent', 'Utilities', 'Food', 'Travel', 'Software', 'Marketing', 'Freelance', 'Dividends', 'Office'];

function randomBetween(min, max) {
  return +(Math.random() * (max - min) + min).toFixed(2);
}

function randomDate(daysBack) {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysBack));
  return d.toISOString().slice(0, 10);
}

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function main() {
  const db = getDB();

  const existing = db.prepare('SELECT COUNT(*) as c FROM financial_records').get().c;
  if (existing > 0) {
    console.log(`Database already has ${existing} records. Skipping seed.`);
    console.log('To re-seed, delete finance.db and run again.');
    return;
  }

  const admin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (!admin) {
    console.error('No admin user found. Make sure the app has run once to initialize.');
    process.exit(1);
  }

  const insert = db.prepare(`
    INSERT INTO financial_records (id, amount, type, category, date, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((records) => {
    for (const r of records) insert.run(r.id, r.amount, r.type, r.category, r.date, r.notes, r.createdBy);
  });

  const records = [];

  // Income records
  const incomeCategories = ['Salary', 'Freelance', 'Dividends'];
  for (let i = 0; i < 40; i++) {
    records.push({
      id: uuidv4(),
      amount: randomBetween(500, 8000),
      type: 'income',
      category: randomItem(incomeCategories),
      date: randomDate(180),
      notes: `Income entry ${i + 1}`,
      createdBy: admin.id
    });
  }

  // Expense records
  const expenseCategories = ['Rent', 'Utilities', 'Food', 'Travel', 'Software', 'Marketing', 'Office'];
  for (let i = 0; i < 60; i++) {
    records.push({
      id: uuidv4(),
      amount: randomBetween(20, 3000),
      type: 'expense',
      category: randomItem(expenseCategories),
      date: randomDate(180),
      notes: `Expense entry ${i + 1}`,
      createdBy: admin.id
    });
  }

  insertMany(records);

  console.log(`✓ Seeded ${records.length} financial records (40 income, 60 expense)`);
  console.log('Run the server and explore /dashboard/summary to see the data.');
}

main();
