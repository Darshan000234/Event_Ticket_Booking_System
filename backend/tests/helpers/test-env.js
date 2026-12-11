import dotenv from "dotenv";

export function loadTestEnv() {
    const result = dotenv.config({
        path: ".env.test",
        override: true
    });

    if (result.error || !result.parsed?.DATABASE_URL) {
        throw new Error("Test database configuration is missing");
    }

    const databaseUrl = new URL(process.env.DATABASE_URL);

    const isLocal = [
        "localhost",
        "127.0.0.1"
    ].includes(databaseUrl.hostname);
    
    if (!isLocal || databaseUrl.pathname !== "/event_test") {
        throw new Error(
            "Tests must use the isolated local event_test database"
        );
    }

    process.env.NODE_ENV = "test";
}