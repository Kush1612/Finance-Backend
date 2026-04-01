
const http = require('http');
const app = require('../src/app');


function request(server, method, path, body, token) {
  return new Promise((resolve, reject) => {
    const addr  = server.address();
    const port  = addr.port;
    const data  = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (data)  headers['Content-Length'] = Buffer.byteLength(data);

    const req = http.request({ hostname: '127.0.0.1', port, method, path, headers }, (res) => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, body: raw }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}



let passed = 0, failed = 0;

function assert(name, condition, detail = '') {
  if (condition) {
    console.log(`  ✓ ${name}`);
    passed++;
  } else {
    console.error(`  ✗ ${name}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}



async function run() {
  const server = await new Promise(r => {
    const s = http.createServer(app);
    s.listen(0, '127.0.0.1', () => r(s));
  });

  console.log(`\nRunning tests on port ${server.address().port}\n`);

  let adminToken, analystToken, viewerToken;
  let recordId;

  console.log('[ Auth ]');

  {
    const r = await request(server, 'POST', '/auth/login', { email: 'admin@finance.dev', password: 'admin123' });
    assert('Admin login returns 200',   r.status === 200, `got ${r.status}`);
    assert('Admin login returns token', !!r.body.token);
    adminToken = r.body.token;
  }

  {
    const r = await request(server, 'POST', '/auth/login', { email: 'analyst@finance.dev', password: 'analyst123' });
    assert('Analyst login returns 200', r.status === 200);
    analystToken = r.body.token;
  }

  {
    const r = await request(server, 'POST', '/auth/login', { email: 'viewer@finance.dev', password: 'viewer123' });
    assert('Viewer login returns 200',  r.status === 200);
    viewerToken = r.body.token;
  }

  {
    const r = await request(server, 'POST', '/auth/login', { email: 'nobody@x.com', password: 'wrong' });
    assert('Bad credentials return 401', r.status === 401);
  }

  {
    const r = await request(server, 'POST', '/auth/login', { email: 'not-an-email', password: 'x' });
    assert('Invalid email format returns 422', r.status === 422);
  }

  console.log('\n[ Records — create ]');

  {
    const r = await request(server, 'POST', '/records', {
      amount: 1500, type: 'income', category: 'Salary', date: '2024-06-01', notes: 'June salary'
    }, adminToken);
    assert('Admin can create record (201)', r.status === 201);
    recordId = r.body.id;
  }

  {
    const r = await request(server, 'POST', '/records', {
      amount: 200, type: 'expense', category: 'Food', date: '2024-06-05'
    }, analystToken);
    assert('Analyst can create record (201)', r.status === 201);
  }

  {
    const r = await request(server, 'POST', '/records', {
      amount: 50, type: 'expense', category: 'Travel', date: '2024-06-10'
    }, viewerToken);
    assert('Viewer cannot create record (403)', r.status === 403);
  }

  {
    const r = await request(server, 'POST', '/records', {
      amount: -10, type: 'income', category: 'Test', date: '2024-06-01'
    }, adminToken);
    assert('Negative amount rejected (422)', r.status === 422);
  }

  {
    const r = await request(server, 'POST', '/records', {
      amount: 100, type: 'invalid', category: 'Test', date: '2024-06-01'
    }, adminToken);
    assert('Invalid type rejected (422)', r.status === 422);
  }

 
  console.log('\n[ Records — read ]');

  {
    const r = await request(server, 'GET', '/records', null, viewerToken);
    assert('Viewer can list records (200)', r.status === 200);
    assert('Records list has pagination', !!r.body.pagination);
  }

  {
    const r = await request(server, 'GET', `/records/${recordId}`, null, viewerToken);
    assert('Viewer can get record by id (200)', r.status === 200);
    assert('Record has correct amount', r.body.amount === 1500);
  }

  {
    const r = await request(server, 'GET', '/records?type=income', null, adminToken);
    assert('Filter by type works', r.status === 200);
  }

  {
    const r = await request(server, 'GET', '/records', null, null);
    assert('Unauthenticated request rejected (401)', r.status === 401);
  }

  
  console.log('\n[ Records — update & delete ]');

  {
    const r = await request(server, 'PATCH', `/records/${recordId}`, { amount: 1800 }, adminToken);
    assert('Admin can update record (200)', r.status === 200);
    assert('Updated amount is correct', r.body.amount === 1800);
  }

  {
    const r = await request(server, 'PATCH', `/records/${recordId}`, { amount: 999 }, viewerToken);
    assert('Viewer cannot update record (403)', r.status === 403);
  }

  {
    const r = await request(server, 'DELETE', `/records/${recordId}`, null, analystToken);
    assert('Analyst cannot delete record (403)', r.status === 403);
  }

  {
    const r = await request(server, 'DELETE', `/records/${recordId}`, null, adminToken);
    assert('Admin can soft-delete record (200)', r.status === 200);
  }

  {
    const r = await request(server, 'GET', `/records/${recordId}`, null, adminToken);
    assert('Soft-deleted record is not accessible (404)', r.status === 404);
  }

  
  console.log('\n[ Dashboard ]');

  {
    const r = await request(server, 'GET', '/dashboard/summary', null, adminToken);
    assert('Admin can view summary (200)',          r.status === 200);
    assert('Summary has net_balance',              r.body.net_balance !== undefined);
    assert('Summary has total_income',             r.body.total_income !== undefined);
    assert('Summary has total_expenses',           r.body.total_expenses !== undefined);
  }

  {
    const r = await request(server, 'GET', '/dashboard/summary', null, analystToken);
    assert('Analyst can view summary (200)', r.status === 200);
  }

  {
    const r = await request(server, 'GET', '/dashboard/summary', null, viewerToken);
    assert('Viewer cannot view dashboard (403)', r.status === 403);
  }

  {
    const r = await request(server, 'GET', '/dashboard/by-category', null, adminToken);
    assert('Category breakdown returns 200', r.status === 200);
    assert('Category breakdown is an array', Array.isArray(r.body));
  }

  {
    const r = await request(server, 'GET', '/dashboard/trends?period=monthly', null, adminToken);
    assert('Monthly trends return 200', r.status === 200);
  }

  {
    const r = await request(server, 'GET', '/dashboard/recent?limit=5', null, adminToken);
    assert('Recent activity returns 200',           r.status === 200);
    assert('Recent activity is an array',           Array.isArray(r.body));
  }

  
  console.log('\n[ Users ]');

  {
    const r = await request(server, 'GET', '/users', null, adminToken);
    assert('Admin can list users (200)',   r.status === 200);
    assert('User list has pagination',    !!r.body.pagination);
  }

  {
    const r = await request(server, 'GET', '/users', null, analystToken);
    assert('Analyst cannot list all users (403)', r.status === 403);
  }

  
  console.log(`\n${'─'.repeat(40)}`);
  console.log(`Results: ${passed} passed, ${failed} failed`);
  if (failed === 0) console.log('All tests passed ✓');

  server.close();
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(err => {
  console.error('Test runner error:', err);
  process.exit(1);
});
