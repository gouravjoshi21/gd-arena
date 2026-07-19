import { defineConfig } from "@prisma/config";
import fs from "fs";

if (fs.existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  datasource: {
    url: process.env.DATABASE_URL!,
  },
});
