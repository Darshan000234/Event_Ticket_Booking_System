import {
    render,
    screen,
    fireEvent,
    waitFor
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach
} from "vitest";

import { MemoryRouter } from "react-router-dom";
import { AxiosError } from "axios";

import App from "../App";
import api from "../api/client";
import AuthProvider from "../auth/AuthProvider";
import { SESSION_KEY } from "../auth/session";

vi.mock("../pages/EventsPage", () => ({
    default: function MockEventsPage() {
        return <h1>Explore events</h1>;
    }
}));

vi.mock("../pages/MyBookingsPage", () => ({
    default: function MockMyBookingsPage() {
        return <h1>My bookings</h1>;
    }
}));

vi.mock("../pages/AdminEventsPage", () => ({
    default: function MockAdminEventsPage() {
        return <h1>Manage events</h1>;
    }
}));

function createSession(role = "USER") {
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
            exp: Math.floor(Date.now() / 1000) + 3600
        })
    );

    return {
        token: `${header}.${payload}.test-signature`,
        user
    };
}

function renderApp(path) {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <AuthProvider>
                <App />
            </AuthProvider>
        </MemoryRouter>
    );
}

function response(config, data, status = 200) {
    return {
        config,
        data,
        status,
        statusText: "",
        headers: {}
    };
}

function rejectRequest(config, status, message) {
    throw new AxiosError(
        message,
        undefined,
        config,
        undefined,
        response(config, { message }, status)
    );
}

function fillField(label, value) {
    fireEvent.change(
        screen.getByLabelText(label),
        {
            target: { value }
        }
    );
}

function fillRegistration(overrides = {}) {
    const values = {
        name: "Test User",
        email: "user@example.com",
        password: "Password123",
        confirmPassword: "Password123",
        ...overrides
    };

    fillField(/^Full name/, values.name);
    fillField(/^Email address/, values.email);
    fillField(/^Password/, values.password);
    fillField(/^Confirm password/, values.confirmPassword);
}

function fillLogin(overrides = {}) {
    const values = {
        email: "user@example.com",
        password: "Password123",
        ...overrides
    };

    fillField(/^Email address/, values.email);
    fillField(/^Password/, values.password);
}

let originalAdapter;

beforeEach(() => {
    sessionStorage.clear();
    originalAdapter = api.defaults.adapter;
});

afterEach(() => {
    api.defaults.adapter = originalAdapter;
});

describe("Registration page", () => {
    it("prevents submission with invalid registration details", async () => {
        const interaction = userEvent.setup();
        const request = vi.fn();

        api.defaults.adapter = request;

        renderApp("/register");

        fillRegistration({
            name: "   ",
            email: "invalid-email",
            password: "123",
            confirmPassword: "456"
        });

        await interaction.click(
            screen.getByRole("button", {
                name: "Create account"
            })
        );

        expect(
            screen.getByText("Name is required")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Enter a valid email address")
        ).toBeInTheDocument();

        expect(
            screen.getByText(
                "Password must contain at least 8 characters"
            )
        ).toBeInTheDocument();

        expect(
            screen.getByText("Passwords do not match")
        ).toBeInTheDocument();

        expect(request).not.toHaveBeenCalled();
    });

    it("rejects passwords exceeding 72 UTF-8 bytes", async () => {
        const interaction = userEvent.setup();
        const request = vi.fn();

        api.defaults.adapter = request;

        renderApp("/register");

        const password = "€".repeat(25);

        fillRegistration({
            password,
            confirmPassword: password
        });

        await interaction.click(
            screen.getByRole("button", {
                name: "Create account"
            })
        );

        expect(
            screen.getByText(
                "Your password is too long. Please use a shorter password."
            )
        ).toBeInTheDocument();

        expect(request).not.toHaveBeenCalled();
    });

    it("registers a user and redirects to login with a success message", async () => {
        const interaction = userEvent.setup();
        const session = createSession();

        const request = vi.fn(async (config) => {
            return response(
                config,
                { user: session.user },
                201
            );
        });

        api.defaults.adapter = request;

        renderApp("/register");

        const password = "€".repeat(24);

        fillRegistration({
            name: "  Test User  ",
            email: "USER@example.com",
            password,
            confirmPassword: password
        });

        await interaction.click(
            screen.getByRole("button", {
                name: "Create account"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Sign in"
            })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("status")
        ).toHaveTextContent(
            "Account created successfully. Please sign in."
        );

        expect(
            screen.getByLabelText(/^Email address/)
        ).toHaveValue("user@example.com");

        expect(request).toHaveBeenCalledTimes(1);

        const config = request.mock.calls[0][0];

        expect(config.url).toBe("/auth/register");
        expect(config.method).toBe("post");

        expect(JSON.parse(config.data)).toEqual({
            name: "Test User",
            email: "user@example.com",
            password
        });

        expect(
            sessionStorage.getItem(SESSION_KEY)
        ).toBeNull();
    });
});

describe("Login page", () => {
    it("prevents submission with invalid login details", async () => {
        const interaction = userEvent.setup();
        const request = vi.fn();

        api.defaults.adapter = request;

        renderApp("/login");

        fillLogin({
            email: "invalid-email",
            password: ""
        });

        await interaction.click(
            screen.getByRole("button", {
                name: "Sign in"
            })
        );

        expect(
            screen.getByText("Enter a valid email address")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Password is required")
        ).toBeInTheDocument();

        expect(request).not.toHaveBeenCalled();
    });

    it.each([
        ["USER", "Explore events"],
        ["ADMIN", "Manage events"]
    ])(
        "logs in a %s and redirects to the appropriate dashboard",
        async (role, heading) => {
            const interaction = userEvent.setup();
            const session = createSession(role);

            const request = vi.fn(async (config) => {
                return response(config, session);
            });

            api.defaults.adapter = request;

            renderApp("/login");

            fillLogin();

            await interaction.click(
                screen.getByRole("button", {
                    name: "Sign in"
                })
            );

            expect(
                await screen.findByRole("heading", {
                    name: heading
                })
            ).toBeInTheDocument();

            expect(
                JSON.parse(
                    sessionStorage.getItem(SESSION_KEY)
                )
            ).toEqual(session);

            const config = request.mock.calls[0][0];

            expect(config.url).toBe("/auth/login");

            expect(JSON.parse(config.data)).toEqual({
                email: "user@example.com",
                password: "Password123"
            });
        }
    );

    it("returns users to their originally requested protected page", async () => {
        const interaction = userEvent.setup();

        api.defaults.adapter = async (config) => {
            return response(config, createSession());
        };

        renderApp("/my-bookings");

        await screen.findByRole("heading", {
            name: "Sign in"
        });

        fillLogin();

        await interaction.click(
            screen.getByRole("button", {
                name: "Sign in"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "My bookings"
            })
        ).toBeInTheDocument();
    });

    it("does not redirect a normal user to the requested admin page", async () => {
        const interaction = userEvent.setup();

        api.defaults.adapter = async (config) => {
            return response(config, createSession("USER"));
        };

        renderApp("/admin/events");

        await screen.findByRole("heading", {
            name: "Sign in"
        });

        fillLogin();

        await interaction.click(
            screen.getByRole("button", {
                name: "Sign in"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Explore events"
            })
        ).toBeInTheDocument();
    });
});

describe("Authentication form errors", () => {
    it.each([
        [
            "/login",
            "Sign in",
            401,
            "Invalid email or password"
        ],
        [
            "/register",
            "Create account",
            409,
            "Email already registered"
        ]
    ])(
        "displays backend errors on %s",
        async (path, buttonLabel, status, message) => {
            const interaction = userEvent.setup();

            api.defaults.adapter = async (config) => {
                return rejectRequest(config, status, message);
            };

            renderApp(path);

            if (path === "/login") {
                fillLogin();
            } else {
                fillRegistration();
            }

            await interaction.click(
                screen.getByRole("button", {
                    name: buttonLabel
                })
            );

            expect(
                await screen.findByRole("alert")
            ).toHaveTextContent(message);

            expect(
                screen.getByRole("button", {
                    name: buttonLabel
                })
            ).toBeEnabled();

            expect(
                sessionStorage.getItem(SESSION_KEY)
            ).toBeNull();
        }
    );
});

describe("Pending authentication requests", () => {
    it.each([
        [
            "/login",
            "Login form",
            "Sign in",
            "Signing in...",
            "Explore events"
        ],
        [
            "/register",
            "Registration form",
            "Create account",
            "Creating account...",
            "Sign in"
        ]
    ])(
        "prevents repeated submissions on %s",
        async (
            path,
            formName,
            buttonLabel,
            pendingLabel,
            destinationHeading
        ) => {
            const interaction = userEvent.setup();
            const session = createSession();

            let releaseRequest;

            const pendingRequest = new Promise((resolve) => {
                releaseRequest = resolve;
            });

            const request = vi.fn(async (config) => {
                await pendingRequest;

                return path === "/login"
                    ? response(config, session)
                    : response(
                        config,
                        { user: session.user },
                        201
                    );
            });

            api.defaults.adapter = request;

            renderApp(path);

            if (path === "/login") {
                fillLogin();
            } else {
                fillRegistration();
            }

            await interaction.click(
                screen.getByRole("button", {
                    name: buttonLabel
                })
            );

            const pendingButton = await screen.findByRole(
                "button",
                { name: pendingLabel }
            );

            expect(pendingButton).toBeDisabled();

            await waitFor(() => {
                expect(request).toHaveBeenCalledTimes(1);
            });

            await interaction.click(pendingButton);

            fireEvent.submit(
                screen.getByRole("form", {
                    name: formName
                })
            );

            releaseRequest();

            expect(
                await screen.findByRole("heading", {
                    name: destinationHeading
                })
            ).toBeInTheDocument();

            expect(request).toHaveBeenCalledTimes(1);
        }
    );
});

describe("Authentication navigation", () => {
    it.each([
        ["/login", "USER", "Explore events"],
        ["/register", "ADMIN", "Manage events"]
    ])(
        "redirects authenticated visitors away from %s",
        async (path, role, heading) => {
            sessionStorage.setItem(
                SESSION_KEY,
                JSON.stringify(createSession(role))
            );

            renderApp(path);

            expect(
                await screen.findByRole("heading", {
                    name: heading
                })
            ).toBeInTheDocument();
        }
    );

    it("allows users to show and hide their password", async () => {
        const interaction = userEvent.setup();

        renderApp("/login");

        const password = screen.getByLabelText(/^Password/);

        expect(password).toHaveAttribute("type", "password");

        await interaction.click(
            screen.getByRole("button", {
                name: "Show password"
            })
        );

        expect(password).toHaveAttribute("type", "text");

        await interaction.click(
            screen.getByRole("button", {
                name: "Hide password"
            })
        );

        expect(password).toHaveAttribute("type", "password");
    });

    it("signs out through the navigation and returns to login", async () => {
        const interaction = userEvent.setup();

        sessionStorage.setItem(
            SESSION_KEY,
            JSON.stringify(createSession())
        );

        renderApp("/events");

        await interaction.click(
            screen.getByRole("button", {
                name: "Sign out"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Sign in"
            })
        ).toBeInTheDocument();

        expect(
            sessionStorage.getItem(SESSION_KEY)
        ).toBeNull();
    });
});