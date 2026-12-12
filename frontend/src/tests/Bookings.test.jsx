import {
    render,
    screen,
    within,
    fireEvent,
    waitFor,
    act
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

function seedSession() {
    const user = {
        id: 1,
        name: "Test User",
        email: "user@example.com",
        role: "USER"
    };

    const header = btoa(JSON.stringify({
        alg: "HS256",
        typ: "JWT"
    }));

    const payload = btoa(JSON.stringify({
        sub: String(user.id),
        role: user.role,
        exp: Math.floor(Date.now() / 1000) + 3600
    }));

    sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
            token: `${header}.${payload}.test-signature`,
            user
        })
    );
}

function renderApp(path) {
    seedSession();

    return render(
        <MemoryRouter initialEntries={[path]}>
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
        category: "CONFERENCE",
        venue: "Pune",
        dateTime: "2035-01-20T10:00:00.000Z",
        ticketPrice: 50000,
        seatsAvailable: 5,
        ...overrides
    };
}

function createBooking(overrides = {}) {
    return {
        id: 15,
        userId: 1,
        eventId: 1,
        tickets: 2,
        totalPrice: "100000",
        bookedAt: "2034-12-20T10:00:00.000Z",
        status: "CONFIRMED",
        event: createEvent(),
        ...overrides
    };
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

function deferred() {
    let resolve;

    const promise = new Promise((done) => {
        resolve = done;
    });

    return { promise, resolve };
}

async function openBookingModal(interaction) {
    await interaction.click(
        await screen.findByRole("button", {
            name: "Book Tech Conference"
        })
    );

    return screen.findByRole("dialog", {
        name: "Book tickets"
    });
}

async function openCancellationDialog(interaction) {
    await interaction.click(
        await screen.findByRole("button", {
            name: "Cancel booking #15"
        })
    );

    return screen.findByRole("dialog", {
        name: "Cancel booking?"
    });
}

function postRequests(request) {
    return request.mock.calls.filter(
        ([config]) => config.method === "post"
    );
}

let originalAdapter;

beforeEach(() => {
    originalAdapter = api.defaults.adapter;

    vi.setSystemTime(
        new Date("2035-01-01T10:00:00.000Z")
    );
});

afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.useRealTimers();
});

describe("Ticket booking", () => {
    it.each(["", "0", "-1", "1.5", "6"])(
        "prevents submission with invalid quantity %j",
        async (quantity) => {
            const interaction = userEvent.setup();

            const request = vi.fn(async (config) => {
                return response(config, {
                    events: [createEvent()]
                });
            });

            api.defaults.adapter = request;

            renderApp("/events");

            const modal =
                await openBookingModal(interaction);

            fireEvent.change(
                within(modal).getByLabelText(
                    "Ticket quantity"
                ),
                {
                    target: { value: quantity }
                }
            );

            await interaction.click(
                within(modal).getByRole("button", {
                    name: "Confirm booking"
                })
            );

            expect(
                within(modal).getByText(
                    "Enter a whole number from 1 to 5"
                )
            ).toBeInTheDocument();

            expect(postRequests(request)).toHaveLength(0);
        }
    );

    it("books tickets and refreshes the currently filtered events", async () => {
        const interaction = userEvent.setup();

        let seatsAvailable = 5;

        const request = vi.fn(async (config) => {
            if (config.method === "get") {
                return response(config, {
                    events: [
                        createEvent({ seatsAvailable })
                    ]
                });
            }

            expect(config.url).toBe("/events/1/book");

            expect(JSON.parse(config.data)).toEqual({
                tickets: 2
            });

            seatsAvailable = 3;

            return response(config, {
                booking: createBooking()
            }, 201);
        });

        api.defaults.adapter = request;

        renderApp("/events");

        await screen.findByRole("heading", {
            name: "Tech Conference"
        });

        fireEvent.change(
            screen.getByLabelText("Event name"),
            {
                target: { value: "Tech" }
            }
        );

        await interaction.click(
            screen.getByRole("button", {
                name: "Apply filters"
            })
        );

        await waitFor(() => {
            expect(request).toHaveBeenCalledTimes(2);
        });

        const modal =
            await openBookingModal(interaction);

        await interaction.click(
            within(modal).getByRole("button", {
                name: "Increase quantity"
            })
        );

        expect(
            within(modal).getByLabelText(
                "Ticket quantity"
            )
        ).toHaveValue("2");

        expect(
            within(modal).getByText("₹1,000")
        ).toBeInTheDocument();

        await interaction.click(
            within(modal).getByRole("button", {
                name: "Confirm booking"
            })
        );

        expect(
            await screen.findByText(
                "Booking #15 confirmed successfully."
            )
        ).toBeInTheDocument();

        expect(
            await screen.findByText("3 seats available")
        ).toBeInTheDocument();

        expect(
            screen.queryByRole("dialog")
        ).not.toBeInTheDocument();

        const lastConfig =
            request.mock.calls.at(-1)[0];

        expect(lastConfig.url).toBe("/events/search");

        expect(lastConfig.params).toEqual({
            name: "Tech"
        });

        expect(postRequests(request)).toHaveLength(1);
    });

    it("prevents repeated booking submissions while pending", async () => {
        const interaction = userEvent.setup();
        const pending = deferred();

        const request = vi.fn(async (config) => {
            if (config.method === "get") {
                return response(config, {
                    events: [createEvent()]
                });
            }

            await pending.promise;

            return response(config, {
                booking: createBooking({
                    tickets: 1,
                    totalPrice: "50000"
                })
            }, 201);
        });

        api.defaults.adapter = request;

        renderApp("/events");

        const modal =
            await openBookingModal(interaction);

        await interaction.click(
            within(modal).getByRole("button", {
                name: "Confirm booking"
            })
        );

        expect(
            within(modal).getByRole("button", {
                name: "Booking..."
            })
        ).toBeDisabled();

        await waitFor(() => {
            expect(postRequests(request)).toHaveLength(1);
        });

        fireEvent.submit(
            within(modal).getByRole("form", {
                name: "Book tickets"
            })
        );

        expect(postRequests(request)).toHaveLength(1);

        await act(async () => {
            pending.resolve();
        });

        expect(
            await screen.findByText(
                "Booking #15 confirmed successfully."
            )
        ).toBeInTheDocument();

        expect(postRequests(request)).toHaveLength(1);
    });

    it.each([
        [409, "Insufficient available seats"],
        [400, "Event has already started"]
    ])(
        "displays booking rejection and refreshes availability",
        async (status, message) => {
            const interaction = userEvent.setup();

            let rejected = false;

            const request = vi.fn(async (config) => {
                if (config.method === "post") {
                    rejected = true;

                    return rejectRequest(
                        config,
                        status,
                        message
                    );
                }

                return response(config, {
                    events: rejected && status === 400
                        ? []
                        : [
                            createEvent({
                                seatsAvailable:
                                    rejected ? 0 : 5
                            })
                        ]
                });
            });

            api.defaults.adapter = request;

            renderApp("/events");

            const modal =
                await openBookingModal(interaction);

            await interaction.click(
                within(modal).getByRole("button", {
                    name: "Confirm booking"
                })
            );

            expect(
                await screen.findByRole("alert")
            ).toHaveTextContent(message);

            if (status === 409) {
                expect(
                    await screen.findByRole("button", {
                        name: "Book Tech Conference"
                    })
                ).toBeDisabled();
            } else {
                expect(
                    await screen.findByRole("heading", {
                        name: "No upcoming events"
                    })
                ).toBeInTheDocument();
            }

            expect(request).toHaveBeenCalledTimes(3);
            expect(postRequests(request)).toHaveLength(1);
        }
    );
});

describe("My bookings", () => {
    it("displays historical prices and preserves backend order", async () => {
        api.defaults.adapter = async (config) => {
            expect(config.url).toBe("/bookings/me");

            return response(config, {
                bookings: [
                    createBooking({
                        id: 20,
                        status: "CANCELLED",
                        totalPrice: "9007199254740993"
                    }),

                    createBooking({
                        event: createEvent({
                            ticketPrice: 90000
                        })
                    })
                ]
            });
        };

        renderApp("/my-bookings");

        const historicalBooking =
            await screen.findByRole("article", {
                name: "Booking #15"
            });

        expect(
            within(historicalBooking).getByText("₹1,000")
        ).toBeInTheDocument();

        expect(
            within(historicalBooking).getByText("Confirmed")
        ).toBeInTheDocument();

        const largeBooking = screen.getByRole("article", {
            name: "Booking #20"
        });

        expect(
            within(largeBooking).getByText(
                "₹9,00,71,99,25,47,409.93"
            )
        ).toBeInTheDocument();

        expect(
            within(largeBooking).getByText("Cancelled")
        ).toBeInTheDocument();

        const cards = screen.getAllByRole("article");

        expect(cards[0]).toHaveAccessibleName("Booking #20");
        expect(cards[1]).toHaveAccessibleName("Booking #15");
    });

    it("does not allow cancellation of cancelled or started bookings", async () => {
        api.defaults.adapter = async (config) => {
            return response(config, {
                bookings: [
                    createBooking({
                        id: 20,
                        status: "CANCELLED"
                    }),

                    createBooking({
                        id: 21,
                        event: createEvent({
                            dateTime:
                                "2034-12-25T10:00:00.000Z"
                        })
                    })
                ]
            });
        };

        renderApp("/my-bookings");

        await screen.findByRole("article", {
            name: "Booking #20"
        });

        expect(
            screen.queryByRole("button", {
                name: /^Cancel booking #/
            })
        ).not.toBeInTheDocument();

        expect(
            screen.getByText("Event already started")
        ).toBeInTheDocument();
    });

    it("shows an empty state with navigation to events", async () => {
        api.defaults.adapter = async (config) => {
            return response(config, {
                bookings: []
            });
        };

        renderApp("/my-bookings");

        expect(
            await screen.findByRole("heading", {
                name: "No bookings yet"
            })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("link", {
                name: "Explore events"
            })
        ).toHaveAttribute("href", "/events");
    });
});

describe("Booking cancellation", () => {
    it("waits for server confirmation and retains the cancelled booking", async () => {
        const interaction = userEvent.setup();

        const pending = deferred();

        let booking = createBooking();

        const request = vi.fn(async (config) => {
            if (config.method === "get") {
                return response(config, {
                    bookings: [booking]
                });
            }

            expect(config.url).toBe(
                "/bookings/15/cancel"
            );

            await pending.promise;

            booking = {
                ...booking,
                status: "CANCELLED"
            };

            return response(config, { booking });
        });

        api.defaults.adapter = request;

        renderApp("/my-bookings");

        const modal =
            await openCancellationDialog(interaction);

        expect(postRequests(request)).toHaveLength(0);

        await interaction.click(
            within(modal).getByRole("button", {
                name: "Confirm cancellation"
            })
        );

        expect(
            within(modal).getByRole("button", {
                name: "Cancelling..."
            })
        ).toBeDisabled();

        expect(
            screen.getByText("Confirmed")
        ).toBeInTheDocument();

        await waitFor(() => {
            expect(postRequests(request)).toHaveLength(1);
        });

        fireEvent.submit(
            within(modal).getByRole("form", {
                name: "Cancel booking"
            })
        );

        expect(postRequests(request)).toHaveLength(1);

        await act(async () => {
            pending.resolve();
        });

        expect(
            await screen.findByText(
                "Booking #15 cancelled successfully."
            )
        ).toBeInTheDocument();

        const cancelledBooking =
            await screen.findByRole("article", {
                name: "Booking #15"
            });

        expect(
            within(cancelledBooking).getByText("Cancelled")
        ).toBeInTheDocument();

        expect(
            within(cancelledBooking).getByText("₹1,000")
        ).toBeInTheDocument();

        expect(
            within(cancelledBooking).queryByRole("button", {
                name: "Cancel booking #15"
            })
        ).not.toBeInTheDocument();

        expect(postRequests(request)).toHaveLength(1);
        expect(request).toHaveBeenCalledTimes(3);
    });

    it.each([
        [403, "You cannot cancel this booking"],
        [400, "Event has already started"],
        [409, "Maximum seat capacity exceeded"]
    ])(
        "does not incorrectly change status after cancellation fails",
        async (status, message) => {
            const interaction = userEvent.setup();

            api.defaults.adapter = async (config) => {
                if (config.method === "post") {
                    return rejectRequest(
                        config,
                        status,
                        message
                    );
                }

                return response(config, {
                    bookings: [createBooking()]
                });
            };

            renderApp("/my-bookings");

            const modal =
                await openCancellationDialog(interaction);

            await interaction.click(
                within(modal).getByRole("button", {
                    name: "Confirm cancellation"
                })
            );

            expect(
                await screen.findByRole("alert")
            ).toHaveTextContent(message);

            const booking =
                await screen.findByRole("article", {
                    name: "Booking #15"
                });

            expect(
                within(booking).getByText("Confirmed")
            ).toBeInTheDocument();

            expect(
                within(booking).queryByText("Cancelled")
            ).not.toBeInTheDocument();
        }
    );
});