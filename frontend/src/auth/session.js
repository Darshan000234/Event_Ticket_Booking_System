export const SESSION_KEY = "evently.session";

export const SESSION_INVALIDATED_EVENT =
    "evently:session-invalidated";

function decodeToken(token) {
    try {
        const parts = token.split(".");

        if (parts.length !== 3) {
            return null;
        }

        const payload = parts[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        return JSON.parse(atob(payload));
    } catch {
        return null;
    }
}

export function getSessionExpiry(token) {
    const payload = decodeToken(token);

    if (!Number.isFinite(payload?.exp)) {
        return 0;
    }

    return payload.exp * 1000;
}

function isValidSession(session) {
    if (
        !session ||
        typeof session.token !== "string" ||
        !session.user
    ) {
        return false;
    }

    const { user, token } = session;

    const payload = decodeToken(token);

    return (
        Number.isSafeInteger(user.id) &&
        user.id > 0 &&
        typeof user.name === "string" &&
        typeof user.email === "string" &&
        ["USER", "ADMIN"].includes(user.role) &&
        payload?.sub === String(user.id) &&
        payload?.role === user.role &&
        Number.isFinite(payload?.exp)
    );
}

function readStoredSession() {
    try {
        const rawSession =
            sessionStorage.getItem(SESSION_KEY);

        if (!rawSession) {
            return null;
        }

        const session = JSON.parse(rawSession);

        return isValidSession(session)
            ? session
            : null;
    } catch {
        return null;
    }
}

export function readSession() {
    const session = readStoredSession();

    if (
        !session ||
        getSessionExpiry(session.token) <= Date.now()
    ) {
        return null;
    }

    return session;
}

export function saveSession(session) {
    if (
        !isValidSession(session) ||
        getSessionExpiry(session.token) <= Date.now()
    ) {
        throw new Error(
            "The server returned an invalid authentication session"
        );
    }

    sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify(session)
    );
}

export function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
}

export function invalidateSession(token) {
    const currentSession = readStoredSession();

    if (currentSession?.token !== token) {
        return;
    }

    clearSession();

    window.dispatchEvent(
        new CustomEvent(SESSION_INVALIDATED_EVENT, {
            detail: token
        })
    );
}