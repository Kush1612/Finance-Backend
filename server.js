const app = require('./src/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Finance Backend running on http://localhost:${PORT}`);
  console.log('Seeded accounts:');
  console.log('  admin@finance.dev   / admin123   (admin)');
  console.log('  analyst@finance.dev / analyst123 (analyst)');
  console.log('  viewer@finance.dev  / viewer123  (viewer)');
});
