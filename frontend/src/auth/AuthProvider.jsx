import {
    useEffect,
    useState
} from "react";

import { AuthContext } from "./authContext";

import {
    readSession,
    saveSession,
    clearSession,
    getSessionExpiry,
    invalidateSession,
    SESSION_INVALIDATED_EVENT
} from "./session";

import { loginUser } from "../api/auth.api";

export default function AuthProvider({ children }) {
    const [session, setSession] = useState(readSession);

    useEffect(() => {
        function handleSessionInvalidation(event) {
            setSession((currentSession) => {
                if (currentSession?.token === event.detail) {
                    return null;
                }

                return currentSession;
            });
        }

        window.addEventListener(
            SESSION_INVALIDATED_EVENT,
            handleSessionInvalidation
        );

        return () => {
            window.removeEventListener(
                SESSION_INVALIDATED_EVENT,
                handleSessionInvalidation
            );
        };
    }, []);

    useEffect(() => {
        if (!session) {
            if (!readSession()) {
                clearSession();
            }

            return;
        }

        let timeoutId;

        function scheduleExpiration() {
            const remainingTime =
                getSessionExpiry(session.token) - Date.now();

            if (remainingTime <= 0) {
                invalidateSession(session.token);
                return;
            }

            timeoutId = window.setTimeout(
                scheduleExpiration,
                Math.min(remainingTime, 2147483647)
            );
        }

        scheduleExpiration();

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [session]);

    async function login(credentials) {
        const result = await loginUser(credentials);

        saveSession(result);

        setSession(result);

        return result.user;
    }

    function logout() {
        clearSession();
        setSession(null);
    }

    const user = session?.user ?? null;

    const value = {
        user,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "ADMIN",
        login,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}