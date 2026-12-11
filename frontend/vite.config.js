import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
    plugins: [
        react(),
        tailwindcss()
    ],

    test: {
        globals: true,
        environment: "jsdom",
        setupFiles: ["./src/tests/setup.js"],

        coverage: {
            provider: "v8",
            include: ["src/**/*.{js,jsx}"],
            exclude: [
                "src/tests/**",
                "src/main.jsx"
            ],
            reporter: ["text", "html", "lcov"]
        }
    }
});