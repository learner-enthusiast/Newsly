/** Import first: evals call OpenAI / Firecrawl but never the database or tracing. */
import "dotenv/config";

process.env.NEATLOGS_API_KEY = "";
process.env.DATABASE_URL = "postgresql://eval:eval@127.0.0.1:1/eval";
process.env.DB_URL = process.env.DATABASE_URL;
