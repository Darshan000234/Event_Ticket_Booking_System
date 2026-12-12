import {
    render,
    screen,
    fireEvent,
    waitFor,
    act,
    within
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

vi.mock("../pages/MyBookingsPage", () => ({
    default: function MockMyBookingsPage() {
        return <h1>My bookings</h1>;
    }
}));

function seedSession() {
    const user = {
        id: 1,
        name: "Test User",
        email: "user@example.com",
        role: "USER"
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
            role: user.role,
            exp: Math.floor(Date.now() / 1000) + 3600
        })
    );

    sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
            token: `${header}.${payload}.test-signature`,
            user
        })
    );
}

function renderDashboard() {
    seedSession();

    return render(
        <MemoryRouter initialEntries={["/events"]}>
            <AuthProvider>
                <App />
            </AuthProvider>
        </MemoryRouter>
    );
}

function createEvent(overrides = {}) {
    return {
        id: 1,
        eventCode: "EVT-001",
        name: "Tech Conference",
        venue: "Pune",
        category: "CONFERENCE",
        dateTime: new Date(
            Date.now() + 86400000
        ).toISOString(),
        ticketPrice: 50000,
        seatsAvailable: 100,
        ...overrides
    };
}

function response(config, events) {
    return {
        config,
        data: { events },
        status: 200,
        statusText: "OK",
        headers: {}
    };
}

function rejectRequest(config, message) {
    throw new AxiosError(
        message,
        undefined,
        config,
        undefined,
        {
            config,
            data: { message },
            status: 500,
            statusText: "Internal Server Error",
            headers: {}
        }
    );
}

function deferred() {
    let resolve;

    const promise = new Promise((done) => {
        resolve = done;
    });

    return { promise, resolve };
}

function fillFilter(label, value) {
    fireEvent.change(
        screen.getByLabelText(label),
        {
            target: { value }
        }
    );
}

async function applyFilters(interaction) {
    await interaction.click(
        screen.getByRole("button", {
            name: "Apply filters"
        })
    );
}

let originalAdapter;

beforeEach(() => {
    originalAdapter = api.defaults.adapter;
});

afterEach(() => {
    api.defaults.adapter = originalAdapter;
});

describe("Upcoming events dashboard", () => {
    it("displays loading and then renders upcoming events", async () => {
        const pending = deferred();

        const request = vi.fn(async (config) => {
            const events = await pending.promise;

            return response(config, events);
        });

        api.defaults.adapter = request;

        renderDashboard();

        expect(
            screen.getByRole("status")
        ).toHaveTextContent("Loading events...");

        await waitFor(() => {
            expect(request).toHaveBeenCalledTimes(1);
        });

        const config = request.mock.calls[0][0];

        expect(config.url).toBe("/events");
        expect(config.method).toBe("get");

        expect(
            config.headers.get("Authorization")
        ).toMatch(/^Bearer /);

        await act(async () => {
            pending.resolve([createEvent()]);
        });

        const card = await screen.findByRole(
            "article",
            { name: "Tech Conference" }
        );

        expect(
            within(card).getByText("Pune")
        ).toBeInTheDocument();

        expect(
            within(card).getByText("₹500")
        ).toBeInTheDocument();

        expect(
            within(card).getByText("100 seats available")
        ).toBeInTheDocument();
    });

    it("disables booking for sold-out and already-started events", async () => {
        const interaction = userEvent.setup();

        const request = vi.fn(async (config) => {
            return response(config, [
                createEvent(),

                createEvent({
                    id: 2,
                    name: "Sold Out Concert",
                    seatsAvailable: 0
                }),

                createEvent({
                    id: 3,
                    name: "Started Conference",
                    dateTime: new Date(
                        Date.now() - 60000
                    ).toISOString()
                }),

                createEvent({
                    id: 4,
                    name: "Free Workshop",
                    ticketPrice: 0
                })
            ]);
        });

        api.defaults.adapter = request;

        renderDashboard();

        const available = await screen.findByRole(
            "button",
            { name: "Book Tech Conference" }
        );

        const soldOut = screen.getByRole(
            "button",
            { name: "Book Sold Out Concert" }
        );

        const started = screen.getByRole(
            "button",
            { name: "Book Started Conference" }
        );

        expect(available).toBeEnabled();
        expect(soldOut).toBeDisabled();
        expect(started).toBeDisabled();

        expect(
            screen.getByText("Sold out")
        ).toBeInTheDocument();

        expect(
            screen.getByText("Event started")
        ).toBeInTheDocument();

        const freeEvent = screen.getByRole(
            "article",
            { name: "Free Workshop" }
        );

        expect(
            within(freeEvent).getByText("Free")
        ).toBeInTheDocument();

        expect(
            within(freeEvent).getByRole("button", {
                name: "Book Free Workshop"
            })
        ).toBeEnabled();

        await interaction.click(available);

const modal = await screen.findByRole("dialog", {
    name: "Book tickets"
});

expect(modal).toBeInTheDocument();

expect(
    within(modal).getByLabelText("Ticket quantity")
).toHaveValue("1");

expect(request).toHaveBeenCalledTimes(1);

await interaction.click(
    within(modal).getByRole("button", {
        name: "Close dialog"
    })
);

expect(
    screen.queryByRole("dialog")
).not.toBeInTheDocument();

        expect(request).toHaveBeenCalledTimes(1);
    });

    it("handles an empty catalogue and empty search results", async () => {
        const interaction = userEvent.setup();

        api.defaults.adapter = async (config) => {
            return response(config, []);
        };

        renderDashboard();

        expect(
            await screen.findByRole("heading", {
                name: "No upcoming events"
            })
        ).toBeInTheDocument();

        fillFilter("Event name", "Unknown event");

        await applyFilters(interaction);

        expect(
            await screen.findByRole("heading", {
                name: "No matching events"
            })
        ).toBeInTheDocument();
    });
});

describe("Event search and filters", () => {
    it("sends the exact supported search parameters", async () => {
        const interaction = userEvent.setup();

        const request = vi.fn(async (config) => {
            return response(config, [
                createEvent({
                    name: config.url === "/events/search"
                        ? "Jazz Night"
                        : "Tech Conference"
                })
            ]);
        });

        api.defaults.adapter = request;

        renderDashboard();

        await screen.findByRole("heading", {
            name: "Tech Conference"
        });

        fillFilter("Event name", "  Jazz  ");
        fillFilter("Venue", "Pune");
        fillFilter("Category", "CONCERT");

        fillFilter("Start date", "2035-01-20");
        fillFilter("End date", "2035-01-20");

        fillFilter("Minimum price (₹)", "0");
        fillFilter("Maximum price (₹)", "499.99");

        expect(request).toHaveBeenCalledTimes(1);

        await applyFilters(interaction);

        expect(
            await screen.findByRole("heading", {
                name: "Jazz Night"
            })
        ).toBeInTheDocument();

        expect(request).toHaveBeenCalledTimes(2);

        const config = request.mock.calls[1][0];

        expect(config.url).toBe("/events/search");

        expect(config.params).toEqual({
            name: "Jazz",
            venue: "Pune",
            category: "CONCERT",

            startDate: new Date(
                2035, 0, 20, 0, 0, 0, 0
            ).toISOString(),

            endDate: new Date(
                2035, 0, 20, 23, 59, 59, 999
            ).toISOString(),

            minPrice: 0,
            maxPrice: 49999
        });
    });

    it("resets filters and restores the upcoming events list", async () => {
        const interaction = userEvent.setup();

        const request = vi.fn(async (config) => {
            if (config.url === "/events/search") {
                return response(config, [
                    createEvent({
                        id: 2,
                        name: "Jazz Night"
                    })
                ]);
            }

            return response(config, [
                createEvent()
            ]);
        });

        api.defaults.adapter = request;

        renderDashboard();

        await screen.findByRole("heading", {
            name: "Tech Conference"
        });

        fillFilter("Event name", "Jazz");

        await applyFilters(interaction);

        await screen.findByRole("heading", {
            name: "Jazz Night"
        });

        expect(
            request.mock.calls[1][0].params
        ).toEqual({
            name: "Jazz"
        });

        await interaction.click(
            screen.getByRole("button", {
                name: "Reset filters"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Tech Conference"
            })
        ).toBeInTheDocument();

        expect(
            screen.getByLabelText("Event name")
        ).toHaveValue("");

        expect(
            screen.queryByRole("heading", {
                name: "Jazz Night"
            })
        ).not.toBeInTheDocument();

        expect(request).toHaveBeenCalledTimes(3);

        expect(
            request.mock.calls[2][0].url
        ).toBe("/events");
    });

    it.each([
        [
            [
                ["Start date", "2035-02-20"],
                ["End date", "2035-02-10"]
            ],
            "End date must be on or after start date"
        ],
        [
            [
                ["Minimum price (₹)", "500"],
                ["Maximum price (₹)", "100"]
            ],
            "Maximum price must be at least minimum price"
        ],
        [
            [
                ["Minimum price (₹)", "-100"]
            ],
            "Enter a price from ₹0 to ₹21,474,836.47 with up to 2 decimal places"
        ],
        [
            [
                ["Maximum price (₹)", "499.999"]
            ],
            "Enter a price from ₹0 to ₹21,474,836.47 with up to 2 decimal places"
        ],
        [
            [
                ["Maximum price (₹)", "21474836.48"]
            ],
            "Enter a price from ₹0 to ₹21,474,836.47 with up to 2 decimal places"
        ]
    ])(
        "prevents requests with invalid filters %j",
        async (fields, message) => {
            const interaction = userEvent.setup();

            const request = vi.fn(async (config) => {
                return response(config, [
                    createEvent()
                ]);
            });

            api.defaults.adapter = request;

            renderDashboard();

            await screen.findByRole("heading", {
                name: "Tech Conference"
            });

            fields.forEach(([label, value]) => {
                fillFilter(label, value);
            });

            await applyFilters(interaction);

            expect(
                screen.getByText(message)
            ).toBeInTheDocument();

            expect(request).toHaveBeenCalledTimes(1);
        }
    );
});

describe("Event request lifecycle", () => {
    it("displays API errors and retries the last applied search", async () => {
        const interaction = userEvent.setup();

        let searchAttempts = 0;

        const request = vi.fn(async (config) => {
            if (config.url === "/events") {
                return response(config, [
                    createEvent()
                ]);
            }

            searchAttempts += 1;

            if (searchAttempts === 1) {
                return rejectRequest(
                    config,
                    "Internal server error"
                );
            }

            return response(config, [
                createEvent({
                    name: "Jazz Night"
                })
            ]);
        });

        api.defaults.adapter = request;

        renderDashboard();

        await screen.findByRole("heading", {
            name: "Tech Conference"
        });

        fillFilter("Event name", "Jazz");

        await applyFilters(interaction);

        expect(
            await screen.findByRole("alert")
        ).toHaveTextContent("Internal server error");

        fillFilter("Event name", "Unapplied search");

        await interaction.click(
            screen.getByRole("button", {
                name: "Retry"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Jazz Night"
            })
        ).toBeInTheDocument();

        expect(request).toHaveBeenCalledTimes(3);

        expect(
            request.mock.calls[2][0].params
        ).toEqual({
            name: "Jazz"
        });
    });

    it("prevents an outdated response from replacing newer results", async () => {
        const interaction = userEvent.setup();

        const olderRequest = deferred();

        const request = vi.fn(async (config) => {
            if (config.url === "/events") {
                return response(config, [
                    createEvent()
                ]);
            }

            if (config.params.name === "Old") {
                const events = await olderRequest.promise;

                return response(config, events);
            }

            return response(config, [
                createEvent({
                    id: 2,
                    name: "New Event"
                })
            ]);
        });

        api.defaults.adapter = request;

        renderDashboard();

        await screen.findByRole("heading", {
            name: "Tech Conference"
        });

        fillFilter("Event name", "Old");

        await applyFilters(interaction);

        await waitFor(() => {
            expect(request).toHaveBeenCalledTimes(2);
        });

        const oldSignal =
            request.mock.calls[1][0].signal;

        fillFilter("Event name", "New");

        await applyFilters(interaction);

        expect(
            await screen.findByRole("heading", {
                name: "New Event"
            })
        ).toBeInTheDocument();

        expect(oldSignal.aborted).toBe(true);

        await act(async () => {
            olderRequest.resolve([
                createEvent({
                    id: 3,
                    name: "Old Event"
                })
            ]);

            await olderRequest.promise;
        });

        expect(
            screen.getByRole("heading", {
                name: "New Event"
            })
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("heading", {
                name: "Old Event"
            })
        ).not.toBeInTheDocument();

        expect(
            screen.queryByRole("alert")
        ).not.toBeInTheDocument();
    });
});