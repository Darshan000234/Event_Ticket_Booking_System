import {
  render,
  screen,
  within,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { MemoryRouter } from "react-router-dom";
import { AxiosError } from "axios";

import App from "../App";
import api from "../api/client";
import AuthProvider from "../auth/AuthProvider";
import { SESSION_KEY } from "../auth/session";

function seedSession(role = "ADMIN") {
  const user = {
    id: 1,
    name: "Test Administrator",
    email: "admin@example.com",
    role,
  };

  const header = btoa(
    JSON.stringify({
      alg: "HS256",
      typ: "JWT",
    }),
  );

  const payload = btoa(
    JSON.stringify({
      sub: String(user.id),
      role,
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  );

  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      token: `${header}.${payload}.test-signature`,
      user,
    }),
  );
}

function renderAdmin(role = "ADMIN") {
  seedSession(role);

  return render(
    <MemoryRouter initialEntries={["/admin/events"]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

function createEvent(overrides = {}) {
  return {
    id: 1,
    eventCode: "EVT-001",
    name: "Tech Conference",
    venue: "Pune",
    category: "CONFERENCE",

    dateTime: new Date(2035, 0, 20, 10, 30, 45, 123).toISOString(),

    ticketPrice: 49900,
    seatsAvailable: 100,
    ...overrides,
  };
}

function response(config, data, status = 200) {
  return {
    config,
    data,
    status,
    statusText: "",
    headers: {},
  };
}

function rejectRequest(config, status, message) {
  throw new AxiosError(
    message,
    undefined,
    config,
    undefined,
    response(config, { message }, status),
  );
}

function mutationRequests(request) {
  return request.mock.calls.filter(([config]) => config.method !== "get");
}

function deferred() {
  let resolve;

  const promise = new Promise((done) => {
    resolve = done;
  });

  return { promise, resolve };
}

function changeField(container, label, value) {
  fireEvent.change(within(container).getByLabelText(label), {
    target: { value },
  });
}

function fillEventForm(dialog, overrides = {}) {
  const values = {
    eventCode: "EVT-002",
    name: "Music Workshop",
    venue: "Mumbai",
    category: "WORKSHOP",
    dateTime: "2035-02-15T14:30",
    ticketPrice: "499.99",
    seatsAvailable: "50",
    ...overrides,
  };

  changeField(dialog, /^Event code/, values.eventCode);
  changeField(dialog, /^Event name/, values.name);
  changeField(dialog, /^Venue/, values.venue);
  changeField(dialog, /^Category/, values.category);

  changeField(dialog, /^Event date and time/, values.dateTime);

  changeField(dialog, /^Ticket price/, values.ticketPrice);

  changeField(dialog, /^Available seats/, values.seatsAvailable);
}

async function openCreate(interaction) {
  await interaction.click(
    screen.getByRole("button", {
      name: "Create event",
    }),
  );

  return screen.findByRole("dialog", {
    name: "Create event",
  });
}

async function openEdit(interaction) {
  await interaction.click(
    await screen.findByRole("button", {
      name: "Edit Tech Conference",
    }),
  );

  return screen.findByRole("dialog", {
    name: "Edit event",
  });
}

async function openDelete(interaction) {
  await interaction.click(
    await screen.findByRole("button", {
      name: "Delete Tech Conference",
    }),
  );

  return screen.findByRole("dialog", {
    name: "Delete event?",
  });
}

async function openAddSeats(interaction) {
  await interaction.click(
    await screen.findByRole("button", {
      name: "Add seats to Tech Conference",
    }),
  );

  return screen.findByRole("dialog", {
    name: "Add seats",
  });
}

let originalAdapter;

beforeEach(() => {
  originalAdapter = api.defaults.adapter;

  vi.setSystemTime(new Date("2035-01-01T10:00:00.000Z"));
});

afterEach(() => {
  api.defaults.adapter = originalAdapter;
  vi.useRealTimers();
});

describe("Admin event dashboard", () => {
  it("does not fetch administrative data for a normal user", async () => {
    const request = vi.fn();

    api.defaults.adapter = request;

    renderAdmin("USER");

    expect(
      await screen.findByRole("heading", {
        name: "Access denied",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("button", {
        name: "Create event",
      }),
    ).not.toBeInTheDocument();

    expect(request).not.toHaveBeenCalled();
  });

  it("loads upcoming events and displays their availability", async () => {
    const request = vi.fn(async (config) => {
      return response(config, {
        events: [
          createEvent(),
          createEvent({
            id: 2,
            eventCode: "EVT-002",
            name: "Sold Out Concert",
            seatsAvailable: 0,
          }),
        ],
      });
    });

    api.defaults.adapter = request;

    renderAdmin();

    expect(
      await screen.findByRole("cell", {
        name: "Tech Conference",
      }),
    ).toBeInTheDocument();

    expect(screen.getByText("Sold out")).toBeInTheDocument();

    expect(request).toHaveBeenCalledTimes(1);

    const config = request.mock.calls[0][0];

    expect(config.url).toBe("/events");

    expect(config.headers.get("Authorization")).toMatch(/^Bearer /);
  });
});

describe("Event creation", () => {
  it("rejects missing fields and invalid numeric values", async () => {
    const interaction = userEvent.setup();

    const request = vi.fn(async (config) => {
      return response(config, {
        events: [createEvent()],
      });
    });

    api.defaults.adapter = request;

    renderAdmin();

    await screen.findByText("Tech Conference");

    const dialog = await openCreate(interaction);

    fillEventForm(dialog, {
      eventCode: "   ",
      name: "",
      dateTime: "",
      ticketPrice: "-100",
      seatsAvailable: "1.5",
    });

    await interaction.click(
      within(dialog).getByRole("button", {
        name: "Create event",
      }),
    );

    expect(
      within(dialog).getByText("Event code is required"),
    ).toBeInTheDocument();

    expect(
      within(dialog).getByText("Event name is required"),
    ).toBeInTheDocument();

    expect(
      within(dialog).getByText("Enter a valid event date and time"),
    ).toBeInTheDocument();

    expect(within(dialog).getByText(/Enter a valid non-negative price/)).toBeInTheDocument();

    expect(
      within(dialog).getByText("Enter a non-negative whole number."),
    ).toBeInTheDocument();

    expect(mutationRequests(request)).toHaveLength(0);
  });

  it.each([
    ["499.99", 49999, "50", 50],
    ["0", 0, "0", 0],
  ])(
    "creates an event with price %s and refreshes the list",
    async (inputPrice, expectedPrice, inputSeats, expectedSeats) => {
      const interaction = userEvent.setup();

      let events = [createEvent()];

      const request = vi.fn(async (config) => {
        if (config.method === "get") {
          return response(config, { events });
        }

        expect(config.url).toBe("/events");
        expect(config.method).toBe("post");

        const payload = JSON.parse(config.data);

        expect(payload).toEqual({
          eventCode: "EVT-002",
          name: "Music Workshop",
          venue: "Mumbai",
          category: "WORKSHOP",

          dateTime: new Date(2035, 1, 15, 14, 30).toISOString(),

          ticketPrice: expectedPrice,
          seatsAvailable: expectedSeats,
        });

        const event = {
          id: 2,
          ...payload,
        };

        events = [...events, event];

        return response(config, { event }, 201);
      });

      api.defaults.adapter = request;

      renderAdmin();

      await screen.findByText("Tech Conference");

      const dialog = await openCreate(interaction);

      fillEventForm(dialog, {
        ticketPrice: inputPrice,
        seatsAvailable: inputSeats,
      });

      await interaction.click(
        within(dialog).getByRole("button", {
          name: "Create event",
        }),
      );

      expect(
        await screen.findByText("Event created successfully."),
      ).toBeInTheDocument();

      expect(
        await screen.findByRole("cell", {
          name: "Music Workshop",
        }),
      ).toBeInTheDocument();

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      expect(mutationRequests(request)).toHaveLength(1);
      expect(request).toHaveBeenCalledTimes(3);
    },
  );

  it("displays duplicate event code errors and preserves the form", async () => {
    const interaction = userEvent.setup();

    const request = vi.fn(async (config) => {
      if (config.method === "get") {
        return response(config, {
          events: [createEvent()],
        });
      }

      return rejectRequest(config, 409, "Event code already exists");
    });

    api.defaults.adapter = request;

    renderAdmin();

    await screen.findByText("Tech Conference");

    const dialog = await openCreate(interaction);

    fillEventForm(dialog, {
      eventCode: "EVT-001",
    });

    await interaction.click(
      within(dialog).getByRole("button", {
        name: "Create event",
      }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Event code already exists",
    );

    expect(within(dialog).getByLabelText(/^Event name/)).toHaveValue(
      "Music Workshop",
    );

    expect(
      within(dialog).getByRole("button", {
        name: "Create event",
      }),
    ).toBeEnabled();

    expect(mutationRequests(request)).toHaveLength(1);
  });

  it("prevents repeated creation submissions while pending", async () => {
    const interaction = userEvent.setup();
    const pending = deferred();

    let events = [createEvent()];

    const request = vi.fn(async (config) => {
      if (config.method === "get") {
        return response(config, { events });
      }

      await pending.promise;

      const event = {
        id: 2,
        ...JSON.parse(config.data),
      };

      events = [...events, event];

      return response(config, { event }, 201);
    });

    api.defaults.adapter = request;

    renderAdmin();

    await screen.findByText("Tech Conference");

    const dialog = await openCreate(interaction);

    fillEventForm(dialog);

    await interaction.click(
      within(dialog).getByRole("button", {
        name: "Create event",
      }),
    );

    expect(
      within(dialog).getByRole("button", {
        name: "Creating...",
      }),
    ).toBeDisabled();

    await waitFor(() => {
      expect(mutationRequests(request)).toHaveLength(1);
    });

    fireEvent.submit(
      within(dialog).getByRole("form", {
        name: "Create event",
      }),
    );

    await act(async () => {
      pending.resolve();
    });

    expect(
      await screen.findByText("Event created successfully."),
    ).toBeInTheDocument();

    expect(mutationRequests(request)).toHaveLength(1);
  });

  it.each(["create", "edit"])(
    "rejects a past event date during %s",
    async (operation) => {
        const interaction = userEvent.setup();

        const request = vi.fn(async (config) => {
            return response(config, {
                events: [createEvent()]
            });
        });

        api.defaults.adapter = request;

        renderAdmin();

        await screen.findByText("Tech Conference");

        const dialog = operation === "create"
            ? await openCreate(interaction)
            : await openEdit(interaction);

        if (operation === "create") {
            fillEventForm(dialog, {
                dateTime: "2000-01-01T10:30"
            });
        } else {
            changeField(
                dialog,
                /^Event date and time/,
                "2000-01-01T10:30"
            );
        }

        await interaction.click(
            within(dialog).getByRole("button", {
                name: operation === "create"
                    ? "Create event"
                    : "Save changes"
            })
        );

        expect(
            within(dialog).getByText(
                "Event date and time must be in the future"
            )
        ).toBeInTheDocument();

        expect(mutationRequests(request)).toHaveLength(0);
    }
);
});

describe("Event editing", () => {
  it("updates event details without overwriting concurrent seat changes", async () => {
  const interaction = userEvent.setup();

  const original = createEvent();

  let currentEvent = { ...original };

  const request = vi.fn(async (config) => {
    if (config.method === "get") {
      return response(config, {
        events: [currentEvent],
      });
    }

    expect(config.method).toBe("put");
    expect(config.url).toBe("/events/1");

    const payload = JSON.parse(config.data);

    expect(payload).toEqual({
      eventCode: "EVT-001",
      name: "Updated Conference",
      venue: "Pune",
      category: "CONFERENCE",
      dateTime: original.dateTime,
      ticketPrice: 49900,
    });

    expect(payload).not.toHaveProperty("seatsAvailable");

    currentEvent = {
      ...currentEvent,
      ...payload,
    };

    return response(config, {
      event: currentEvent,
    });
  });

  api.defaults.adapter = request;

  renderAdmin();

  const dialog = await openEdit(interaction);

  expect(
    within(dialog).getByLabelText(/^Ticket price/)
  ).toHaveValue("499.00");

  expect(
    within(dialog).getByLabelText(/^Available seats/)
  ).toHaveValue("100");

  expect(
    within(dialog).getByLabelText(/^Event date and time/)
  ).toHaveValue("2035-01-20T10:30:45.123");

  // Simulate five tickets being booked while
  // the admin is editing the event.
  currentEvent = {
    ...currentEvent,
    seatsAvailable: 95,
  };

  changeField(dialog, /^Event name/, "Updated Conference");

  await interaction.click(
    within(dialog).getByRole("button", {
      name: "Save changes",
    }),
  );

  expect(
    await screen.findByText("Event updated successfully.")
  ).toBeInTheDocument();

  const row = await screen.findByRole("row", {
    name: /Updated Conference/,
  });

  expect(within(row).getByText("95")).toBeInTheDocument();

  expect(mutationRequests(request)).toHaveLength(1);
  expect(request).toHaveBeenCalledTimes(3);
});

  it("should prevent admins from editing available seats", async () => {
  const interaction = userEvent.setup();

  api.defaults.adapter = vi.fn(async (config) => {
    return response(config, {
      events: [
        createEvent({
          seatsAvailable: 100,
        }),
      ],
    });
  });

  renderAdmin();

  const dialog = await openEdit(interaction);

  const seatsInput = within(dialog).getByLabelText(
    /^Available seats/
  );

  expect(seatsInput).toHaveAttribute("readonly");
  expect(seatsInput).toHaveValue("100");

  await interaction.type(seatsInput, "120");

  expect(seatsInput).toHaveValue("100");

  expect(
    within(dialog).getByText(
      "Seat availability cannot be modified here. Use Add seats to increase the available seats."
    )
  ).toBeInTheDocument();
});
});

describe("Event deletion", () => {
  it("requires confirmation, prevents repeated requests and handles HTTP 204", async () => {
    const interaction = userEvent.setup();

    const pending = deferred();

    let events = [createEvent()];

    const request = vi.fn(async (config) => {
      if (config.method === "get") {
        return response(config, { events });
      }

      expect(config.method).toBe("delete");
      expect(config.url).toBe("/events/1");

      await pending.promise;

      events = [];

      return response(config, "", 204);
    });

    api.defaults.adapter = request;

    renderAdmin();

    const dialog = await openDelete(interaction);

    expect(within(dialog).getByText("Tech Conference")).toBeInTheDocument();

    expect(mutationRequests(request)).toHaveLength(0);

    await interaction.click(
      within(dialog).getByRole("button", {
        name: "Confirm deletion",
      }),
    );

    expect(
      within(dialog).getByRole("button", {
        name: "Deleting...",
      }),
    ).toBeDisabled();

    // No optimistic removal while the POST/DELETE
    // operation remains unresolved.
    expect(
      screen.getByRole("cell", {
        name: "Tech Conference",
        hidden: true,
      }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(mutationRequests(request)).toHaveLength(1);
    });

    fireEvent.submit(
      within(dialog).getByRole("form", {
        name: "Delete event",
      }),
    );

    await act(async () => {
      pending.resolve();
    });

    expect(
      await screen.findByText("Event deleted successfully."),
    ).toBeInTheDocument();

    expect(
      await screen.findByRole("heading", {
        name: "No upcoming events",
      }),
    ).toBeInTheDocument();

    expect(mutationRequests(request)).toHaveLength(1);
    expect(request).toHaveBeenCalledTimes(3);
  });

  it("preserves an event when deletion fails", async () => {
    const interaction = userEvent.setup();

    const request = vi.fn(async (config) => {
      if (config.method === "get") {
        return response(config, {
          events: [createEvent()],
        });
      }

      return rejectRequest(config, 500, "Internal server error");
    });

    api.defaults.adapter = request;

    renderAdmin();

    const dialog = await openDelete(interaction);

    await interaction.click(
      within(dialog).getByRole("button", {
        name: "Confirm deletion",
      }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Internal server error",
    );

    await interaction.click(
      within(dialog).getByRole("button", {
        name: "Keep event",
      }),
    );

    expect(
      screen.getByRole("cell", {
        name: "Tech Conference",
      }),
    ).toBeInTheDocument();
  });
});

describe("Adding available seats", () => {
  it.each(["", "0", "-5", "1.5", "2147483648"])(
    "rejects invalid seat quantity %j",
    async (quantity) => {
      const interaction = userEvent.setup();

      const request = vi.fn(async (config) => {
        return response(config, {
          events: [createEvent()],
        });
      });

      api.defaults.adapter = request;

      renderAdmin();

      const dialog = await openAddSeats(interaction);

      changeField(dialog, /^Additional seats/, quantity);

      await interaction.click(
        within(dialog).getByRole("button", {
          name: "Confirm add seats",
        }),
      );

      expect(
        within(dialog).getByText("Enter a positive whole number."),
      ).toBeInTheDocument();

      expect(mutationRequests(request)).toHaveLength(0);
    },
  );

  it("rejects a known capacity overflow before submitting", async () => {
    const interaction = userEvent.setup();

    const request = vi.fn(async (config) => {
      return response(config, {
        events: [
          createEvent({
            seatsAvailable: 2147483646,
          }),
        ],
      });
    });

    api.defaults.adapter = request;

    renderAdmin();

    const dialog = await openAddSeats(interaction);

    changeField(dialog, /^Additional seats/, "2");

    await interaction.click(
      within(dialog).getByRole("button", {
        name: "Confirm add seats",
      }),
    );

    expect(
      within(dialog).getByText("Maximum seat capacity exceeded"),
    ).toBeInTheDocument();

    expect(mutationRequests(request)).toHaveLength(0);
  });

  it("adds seats once and refreshes server availability", async () => {
    const interaction = userEvent.setup();

    const pending = deferred();

    let event = createEvent();

    const request = vi.fn(async (config) => {
      if (config.method === "get") {
        return response(config, {
          events: [event],
        });
      }

      expect(config.method).toBe("post");
      expect(config.url).toBe("/events/1/add-seats");

      expect(JSON.parse(config.data)).toEqual({
        seats: 50,
      });

      await pending.promise;

      // Server availability may differ from
      // the frontend estimate due to bookings.
      event = {
        ...event,
        seatsAvailable: 145,
      };

      return response(config, { event });
    });

    api.defaults.adapter = request;

    renderAdmin();

    const dialog = await openAddSeats(interaction);

    changeField(dialog, /^Additional seats/, "50");

    expect(within(dialog).getByText("150")).toBeInTheDocument();

    await interaction.click(
      within(dialog).getByRole("button", {
        name: "Confirm add seats",
      }),
    );

    expect(
      within(dialog).getByRole("button", {
        name: "Adding seats...",
      }),
    ).toBeDisabled();

    await waitFor(() => {
      expect(mutationRequests(request)).toHaveLength(1);
    });

    fireEvent.submit(
      within(dialog).getByRole("form", {
        name: "Add seats",
      }),
    );

    await act(async () => {
      pending.resolve();
    });

    expect(
      await screen.findByText("Seats added successfully."),
    ).toBeInTheDocument();

    const row = await screen.findByRole("row", {
      name: /Tech Conference/,
    });

    expect(within(row).getByText("145")).toBeInTheDocument();

    expect(mutationRequests(request)).toHaveLength(1);
    expect(request).toHaveBeenCalledTimes(3);
  });

  it("displays backend capacity errors without changing availability", async () => {
    const interaction = userEvent.setup();

    api.defaults.adapter = async (config) => {
      if (config.method === "get") {
        return response(config, {
          events: [createEvent()],
        });
      }

      return rejectRequest(config, 409, "Maximum seat capacity exceeded");
    };

    renderAdmin();

    const dialog = await openAddSeats(interaction);

    changeField(dialog, /^Additional seats/, "50");

    await interaction.click(
      within(dialog).getByRole("button", {
        name: "Confirm add seats",
      }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Maximum seat capacity exceeded",
    );

    await interaction.click(
      within(dialog).getByRole("button", {
        name: "Cancel",
      }),
    );

    const row = await screen.findByRole("row", {
      name: /Tech Conference/,
    });

    expect(within(row).getByText("100")).toBeInTheDocument();
  });

  it("prevents repeated seat addition after an uncertain request outcome", async () => {
  const interaction = userEvent.setup();

  const pendingRefresh = deferred();

  let event = createEvent({
    seatsAvailable: 100,
  });

  let getRequests = 0;

  const request = vi.fn(async (config) => {
    if (config.method === "get") {
      getRequests++;

      // Simulate a failed first refresh.
      if (getRequests === 2) {
        await pendingRefresh.promise;

        return rejectRequest(
          config,
          503,
          "Unable to refresh events",
        );
      }

      return response(config, {
        events: [event],
      });
    }

    expect(config.method).toBe("post");

    expect(config.url).toBe("/events/1/add-seats");

    expect(JSON.parse(config.data)).toEqual({
      seats: 50,
    });

    // Simulate a successful backend update.
    event = {
      ...event,
      seatsAvailable: event.seatsAvailable + 50,
    };

    // But the frontend never receives the response.
    throw new AxiosError(
      "Request timed out",
      "ECONNABORTED",
      config,
    );
  });

  api.defaults.adapter = request;

  renderAdmin();

  const dialog = await openAddSeats(interaction);

  changeField(dialog, /^Additional seats/, "50");

  await interaction.click(
    within(dialog).getByRole("button", {
      name: "Confirm add seats",
    }),
  );

  // The outcome is uncertain.
  expect(
    await within(dialog).findByRole("alert"),
  ).toHaveTextContent("refresh");

  const confirmButton = within(dialog).getByRole("button", {
    name: "Confirm add seats",
  });

  // Another submission must not be allowed.
  expect(confirmButton).toBeDisabled();

  await interaction.click(confirmButton);

  // Also verify that direct form submission is blocked.
  fireEvent.submit(
    within(dialog).getByRole("form", {
      name: "Add seats",
    }),
  );

  expect(mutationRequests(request)).toHaveLength(1);

  // Closing the dialog must trigger a refresh.
  await interaction.click(
    within(dialog).getByRole("button", {
      name: "Close and refresh",
    }),
  );

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

  expect(
    await screen.findByText("Loading events..."),
  ).toBeInTheDocument();

  expect(
    screen.queryByRole("button", {
      name: "Add seats to Tech Conference",
    }),
  ).not.toBeInTheDocument();

  // Complete the first refresh with an error.
  await act(async () => {
    pendingRefresh.resolve();
  });

  expect(
    await screen.findByText("Unable to refresh events"),
  ).toBeInTheDocument();

  // A failed refresh must not restore stale actions.
  expect(
    screen.queryByRole("button", {
      name: "Add seats to Tech Conference",
    }),
  ).not.toBeInTheDocument();

  // Retry the catalogue request successfully.
  await interaction.click(
    screen.getByRole("button", {
      name: "Retry",
    }),
  );

  const row = await screen.findByRole("row", {
    name: /Tech Conference/,
  });

  // The original request actually succeeded.
  expect(within(row).getByText("150")).toBeInTheDocument();

  // Seat addition becomes available again.
  const reopenedDialog = await openAddSeats(interaction);

  expect(
    within(reopenedDialog).getByText("150"),
  ).toBeInTheDocument();

  expect(
    within(reopenedDialog).getByLabelText(/^Additional seats/),
  ).toHaveValue("");

  expect(
    within(reopenedDialog).getByRole("button", {
      name: "Confirm add seats",
    }),
  ).toBeEnabled();

  // Exactly one mutation request was submitted.
  expect(mutationRequests(request)).toHaveLength(1);

  expect(event.seatsAvailable).toBe(150);
});
});
