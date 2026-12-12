import { useState } from "react";

import {
    render,
    screen,
    waitFor
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    vi
} from "vitest";


import { MemoryRouter } from "react-router-dom";
import { AxiosError } from "axios";

import App from "../App";
import api from "../api/client";
import AuthProvider from "../auth/AuthProvider";
import { useAuth } from "../auth/authContext";
import { SESSION_KEY } from "../auth/session";

vi.mock("../pages/EventsPage", () => ({
    default: function MockEventsPage() {
        return <h1>Explore events</h1>;
    }
}));

vi.mock("../pages/AdminEventsPage", () => ({
    default: function MockAdminEventsPage() {
        return <h1>Manage events</h1>;
    }
}));

function createSession(
    role = "USER",
    expiresIn = 3600
) {
    const user = {
        id: 1,
        name: "Test User",
        email: "user@example.com",
        role
    };

    const header = btoa(
        JSON.stringify({
            alg: "HS256",
            typ: "JWT"
        })
    );

    const payload = btoa(
        JSON.stringify({
            sub: String(user.id),
            role,
            exp: Math.floor(Date.now() / 1000) + expiresIn
        })
    );

    return {
        token: `${header}.${payload}.test-signature`,
        user
    };
}

function seedSession(
    role = "USER",
    expiresIn = 3600
) {
    const session = createSession(role, expiresIn);

    sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify(session)
    );

    return session;
}

function renderApp(path = "/") {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <AuthProvider>
                <App />
            </AuthProvider>
        </MemoryRouter>
    );
}

function createResponse(config, data, status = 200) {
    return {
        data,
        status,
        statusText: "",
        headers: {},
        config
    };
}

function rejectRequest(config, status, message) {
    throw new AxiosError(
        message,
        undefined,
        config,
        undefined,
        createResponse(config, { message }, status)
    );
}

function AuthTestHarness() {
    const { user, login, logout } = useAuth();
    const [error, setError] = useState("");

    async function handleLogin() {
        setError("");

        try {
            await login({
                email: "user@example.com",
                password: "Password123"
            });
        } catch (error) {
            setError(
                error.response?.data?.message ||
                error.message
            );
        }
    }

    async function requestEvents() {
        try {
            await api.get("/events");
        } catch (error) {
            setError(error.response?.data?.message || "Request failed");
        }
    }

    return (
        <>
            <p>
                {user ? `Signed in as ${user.name}` : "Signed out"}
            </p>

            <button onClick={handleLogin}>
                Test login
            </button>

            <button onClick={logout}>
                Test logout
            </button>

            <button onClick={requestEvents}>
                Request events
            </button>

            {error && <p role="alert">{error}</p>}
        </>
    );
}

function renderAuth() {
    return render(
        <AuthProvider>
            <AuthTestHarness />
        </AuthProvider>
    );
}

let originalAdapter;

beforeEach(() => {
    sessionStorage.clear();
    originalAdapter = api.defaults.adapter;
});

afterEach(() => {
    api.defaults.adapter = originalAdapter;
});

describe("Application route protection", () => {
    it("redirects unauthenticated visitors to login", async () => {
        renderApp("/events");

        expect(
            await screen.findByRole("heading", {
                name: "Sign in"
            })
        ).toBeInTheDocument();
    });

    it("redirects unauthenticated admin visitors to login", async () => {
        renderApp("/admin/events");

        expect(
            await screen.findByRole("heading", {
                name: "Sign in"
            })
        ).toBeInTheDocument();
    });

    it("allows authenticated users to view events", async () => {
        seedSession();

        renderApp("/events");

        expect(
            await screen.findByRole("heading", {
                name: "Explore events"
            })
        ).toBeInTheDocument();
    });

    it("denies admin access to normal users", async () => {
        seedSession("USER");

        renderApp("/admin/events");

        expect(
            await screen.findByRole("heading", {
                name: "Access denied"
            })
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("link", {
                name: "Manage events"
            })
        ).not.toBeInTheDocument();
    });

    it("allows administrators to access admin pages", async () => {
        seedSession("ADMIN");

        renderApp("/admin/events");

        expect(
            await screen.findByRole("heading", {
                name: "Manage events"
            })
        ).toBeInTheDocument();
    });
});

describe("Authentication session", () => {
    it("restores an existing session after remounting", () => {
        seedSession();

        const { unmount } = renderAuth();

        expect(
            screen.getByText("Signed in as Test User")
        ).toBeInTheDocument();

        unmount();

        renderAuth();

        expect(
            screen.getByText("Signed in as Test User")
        ).toBeInTheDocument();
    });

    it("does not restore an expired session", async () => {
        seedSession("USER", -60);

        renderApp("/events");

        expect(
            await screen.findByRole("heading", {
                name: "Sign in"
            })
        ).toBeInTheDocument();
    });

    it("establishes a session after successful login", async () => {
        const interaction = userEvent.setup();
        const session = createSession();

        api.defaults.adapter = async (config) => {
            expect(config.url).toBe("/auth/login");
            expect(config.method).toBe("post");

            expect(JSON.parse(config.data)).toEqual({
                email: "user@example.com",
                password: "Password123"
            });

            return createResponse(config, session);
        };

        renderAuth();

        await interaction.click(
            screen.getByRole("button", {
                name: "Test login"
            })
        );

        expect(
            await screen.findByText("Signed in as Test User")
        ).toBeInTheDocument();

        expect(
            JSON.parse(sessionStorage.getItem(SESSION_KEY))
        ).toEqual(session);
    });

    it("does not establish a session after failed login", async () => {
        const interaction = userEvent.setup();

        api.defaults.adapter = async (config) => {
            return rejectRequest(
                config,
                401,
                "Invalid email or password"
            );
        };

        renderAuth();

        await interaction.click(
            screen.getByRole("button", {
                name: "Test login"
            })
        );

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent("Invalid email or password");

        expect(
            screen.getByText("Signed out")
        ).toBeInTheDocument();

        expect(
            sessionStorage.getItem(SESSION_KEY)
        ).toBeNull();
    });

    it("clears the session when the user logs out", async () => {
        const interaction = userEvent.setup();

        seedSession();

        renderAuth();

        await interaction.click(
            screen.getByRole("button", {
                name: "Test logout"
            })
        );

        expect(
            screen.getByText("Signed out")
        ).toBeInTheDocument();

        expect(
            sessionStorage.getItem(SESSION_KEY)
        ).toBeNull();
    });
});

describe("Authenticated API requests", () => {
    it("attaches the bearer token to protected requests", async () => {
        const session = seedSession();

        api.defaults.adapter = async (config) => {
            expect(
                config.headers.get("Authorization")
            ).toBe(`Bearer ${session.token}`);

            return createResponse(config, {
                events: []
            });
        };

        const response = await api.get("/events");

        expect(response.data.events).toEqual([]);
    });

    it("clears the active session after an authenticated 401", async () => {
        const interaction = userEvent.setup();

        seedSession();

        api.defaults.adapter = async (config) => {
            return rejectRequest(
                config,
                401,
                "Invalid or expired token"
            );
        };

        renderAuth();

        await interaction.click(
            screen.getByRole("button", {
                name: "Request events"
            })
        );

        expect(
            await screen.findByText("Signed out")
        ).toBeInTheDocument();

        expect(
            sessionStorage.getItem(SESSION_KEY)
        ).toBeNull();
    });

    it("preserves the session after a 403 response", async () => {
        const interaction = userEvent.setup();
        const session = seedSession();

        api.defaults.adapter = async (config) => {
            return rejectRequest(
                config,
                403,
                "Admin access required"
            );
        };

        renderAuth();

        await interaction.click(
            screen.getByRole("button", {
                name: "Request events"
            })
        );

        await waitFor(() => {
            expect(
                screen.getByRole("alert")
            ).toHaveTextContent("Admin access required");
        });

        expect(
            screen.getByText("Signed in as Test User")
        ).toBeInTheDocument();

        expect(
            JSON.parse(sessionStorage.getItem(SESSION_KEY))
        ).toEqual(session);
    });
});