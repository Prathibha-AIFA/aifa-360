require("dotenv").config();   // 👈 MUST be first

const pool = require("../src/config/db");

(async () => {
  const res = await pool.query("SELECT NOW()");
  console.log("✅ DB time:", res.rows[0]);
  process.exit(0);
})();

