import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = "production";
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

require(path.join(__dirname, "dist", "server.cjs"));
