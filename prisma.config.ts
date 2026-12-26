import "dotenv/config";
import { defineConfig } from "prisma/config";

const databaseUrl = process.env.DATABASE_URL ?? process.env.DB_URL;

export default defineConfig({
  schema: "db/schema",
  migrations: {
    path: "db/schema/migrations",
  },
  // `prisma generate` (postinstall) needs no database, so a fresh clone can install
  // before `.env` exists. Migrate commands still fail clearly without a URL.
  ...(databaseUrl ? { datasource: { url: databaseUrl } } : {}),
});
