import crypto from "crypto";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

/**
 * Creates (or resets) the two accounts used for testing:
 *   admin  - civilbridgerwanda@gmail.com
 *   expert - kagabojeff@gmail.com
 *
 *   npm run create-test-accounts
 *
 * Each gets a freshly generated password, printed once below. To choose your
 * own, set ADMIN_PASSWORD / EXPERT_PASSWORD in the environment first.
 * Accounts are marked email-verified so they can sign in straight away. If an
 * email already exists, its role and password are reset.
 */
const ACCOUNTS = [
  { email: "civilbridgerwanda@gmail.com", name: "CivilBridge Admin", role: "admin", env: "ADMIN_PASSWORD" },
  { email: "kagabojeff@gmail.com", name: "Jeff Kagabo", role: "expert", env: "EXPERT_PASSWORD" },
];

const generate = () => crypto.randomBytes(9).toString("base64url") + "7a!";

async function main() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "civilbridge",
  });

  for (const a of ACCOUNTS) {
    const password = process.env[a.env] || generate();
    if (password.length < 10) throw new Error(`${a.env} must be at least 10 characters.`);
    const hash = await bcrypt.hash(password, 10);
    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [a.email]);
    if (existing.length) {
      await db.query(
        "UPDATE users SET role = ?, password_hash = ?, email_verified = TRUE, is_suspended = FALSE WHERE id = ?",
        [a.role, hash, existing[0].id]
      );
    } else {
      await db.query(
        "INSERT INTO users (id, full_name, email, password_hash, role, email_verified) VALUES (?, ?, ?, ?, ?, TRUE)",
        [crypto.randomUUID(), a.name, a.email, hash, a.role]
      );
    }
    console.log(`${a.role.padEnd(6)} ${a.email}   password: ${password}`);
  }
  console.log("\nSave these now - passwords are not stored anywhere readable. Change them after the first sign-in.");
  await db.end();
}

main().catch((err) => {
  console.error("Failed:", err.message);
  process.exitCode = 1;
});
