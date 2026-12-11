import dotenv from "dotenv";
import { defineConfig, env } from "prisma/config";
import { loadTestEnv } from "./tests/helpers/test-env.js";

if (process.env.NODE_ENV === "test") {
    loadTestEnv();
} else {
    dotenv.config();
}

export default defineConfig({
    schema: "prisma/schema.prisma",

    migrations: {
        path: "prisma/migrations"
    },

    datasource: {
        url: env("DATABASE_URL")
    }
});