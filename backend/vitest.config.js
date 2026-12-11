import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "node",
        globals: true,

        include: ["tests/**/*.test.js"],

        setupFiles: ["./tests/setup.js"],

        fileParallelism: false,

        coverage: {
            provider: "v8",
            include: ["src/**/*.js"],
            exclude: [
                "src/generated/**",
                "src/server.js"
            ],
            reporter: ["text", "html", "lcov"]
        }
    }
});