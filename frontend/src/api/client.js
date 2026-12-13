import axios from "axios";

import {
    readSession,
    invalidateSession
} from "../auth/session";

const baseURL =
    import.meta.env.VITE_API_URL ||
    (
        import.meta.env.DEV ||
        import.meta.env.MODE === "test"
            ? "http://localhost:5000/api"
            : undefined
    );

const api = axios.create({
    baseURL,
    timeout: import.meta.env.PROD ? 90000 : 15000
});

api.interceptors.request.use((config) => {
    if (!config.baseURL) {
        throw new Error("VITE_API_URL is not configured");
    }

    if (config.skipAuth) {
        return config;
    }

    const session = readSession();

    if (session) {
        config.headers.set(
            "Authorization",
            `Bearer ${session.token}`
        );
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,

    (error) => {
        const status = error.response?.status;

        const authorization =
            error.config?.headers?.get?.("Authorization");

        if (
            status === 401 &&
            typeof authorization === "string" &&
            authorization.startsWith("Bearer ")
        ) {
            const token = authorization.slice(7);
            // Invalidate only the session associated with the failed request
// so an older response cannot sign out a newly authenticated user.
            invalidateSession(token);
        }

        return Promise.reject(error);
    }
);

export function getApiErrorMessage(
    error,
    fallback = "Something went wrong. Please try again."
) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
        return message;
    }

    if (error.code === "ECONNABORTED") {
        return "The request timed out. Please try again.";
    }

    if (error.code === "ERR_NETWORK") {
        return "Unable to connect to the server.";
    }

    return fallback;
}

export default api;