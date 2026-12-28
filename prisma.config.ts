import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations need a direct connection; the app itself uses the pooled DATABASE_URL.
const databaseUrl =
  process.env.DIRECT_URL || process.env.DATABASE_URL || process.env.DB_URL;

export default defineConfig({
  schema: "db/schema",
  migrations: {
    path: "db/schema/migrations",
  },
  // `prisma generate` (postinstall) needs no database, so a fresh clone can install
  // before `.env` exists. Migrate commands still fail clearly without a URL.
  ...(databaseUrl ? { datasource: { url: databaseUrl } } : {}),
});
