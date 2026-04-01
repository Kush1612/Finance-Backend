const app = require("./src/app");

const PORT = process.env.PORT || 3000;
const BASE_URL = `https://finance-backend-production-09f2.up.railway.app`;

app.listen(PORT, () => {
  console.log(`Server running at ${BASE_URL}`);
  console.log("Seeded accounts:");
  console.log("  admin@finance.dev   / admin123   (admin)");
  console.log("  analyst@finance.dev / analyst123 (analyst)");
  console.log("  viewer@finance.dev  / viewer123  (viewer)");
});
