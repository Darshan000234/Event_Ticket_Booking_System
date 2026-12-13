import { describe, it, expect, beforeEach, afterEach, afterAll } from "vitest";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { bookEvent } from "../../src/services/booking.service.js";
import app from "../../src/app.js";
import prisma from "../../src/config/database.js";

let eventData;
let email;

beforeEach(() => {
  const uniqueId = randomUUID();

  email = `${uniqueId}@example.com`;

  eventData = {
    eventCode: `EVT-${uniqueId}`,
    name: `Tech Conference ${uniqueId}`,
    venue: "Pune",
    category: "CONFERENCE",
    dateTime: new Date(Date.now() + 86400000).toISOString(),
    ticketPrice: 50000,
    seatsAvailable: 100,
  };
});

afterEach(async () => {
  const eventFilter = {
    OR: [
      { eventCode: eventData.eventCode },
      { name: eventData.name },
      {
        eventCode: {
          startsWith: `${eventData.eventCode}-`,
        },
      },
    ],
  };

  await prisma.booking.deleteMany({
    where: {
      event: {
        is: eventFilter,
      },
    },
  });

  await prisma.event.deleteMany({
    where: eventFilter,
  });

  await prisma.user.deleteMany({
    where: {
      email: {
        in: [email, `booking-${email}`],
      },
    },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function createAuthenticatedUser(role, userEmail = email) {
  const user = await prisma.user.create({
    data: {
      name: "Test User",
      email: userEmail,
      passwordHash: await bcrypt.hash("Password123", 4),
      role,
    },
  });

  const token = jwt.sign(
    {
      sub: String(user.id),
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "1h",
      algorithm: "HS256",
    },
  );

  return { user, token };
}

async function expectInvalidEvent(overrides, message) {
  const { token } = await createAuthenticatedUser("ADMIN");

  const response = await request(app)
    .post("/api/events")
    .set("Authorization", `Bearer ${token}`)
    .send({
      ...eventData,
      ...overrides,
    });

  expect(response.status).toBe(400);
  expect(response.body.message).toBe(message);

  const event = await prisma.event.findFirst({
    where: {
      OR: [{ eventCode: eventData.eventCode }, { name: eventData.name }],
    },
  });

  expect(event).toBeNull();
}

async function createStoredEvent(suffix, dateTime, overrides = {}) {
  return prisma.event.create({
    data: {
      ...eventData,
      ...overrides,
      eventCode: `${eventData.eventCode}-${suffix}`,
      dateTime,
    },
  });
}

async function createSearchFixtures() {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const concert = await createStoredEvent("concert", new Date(now + day), {
    name: "Music Concert",
    venue: "Pune",
    category: "CONCERT",
    ticketPrice: 10000,
  });

  const conference = await createStoredEvent(
    "conference",
    new Date(now + 2 * day),
    {
      name: "Tech Conference",
      venue: "Pune",
      category: "CONFERENCE",
      ticketPrice: 30000,
    },
  );

  const jazz = await createStoredEvent("jazz", new Date(now + 3 * day), {
    name: "Jazz Night",
    venue: "Nashik",
    category: "CONCERT",
    ticketPrice: 50000,
  });

  const festival = await createStoredEvent(
    "festival",
    new Date(now + 4 * day),
    {
      name: "Rock Festival",
      venue: "Mumbai",
      category: "CONCERT",
      ticketPrice: 70000,
    },
  );

  await createStoredEvent("past", new Date(now - day), {
    name: "Past Music Concert",
    venue: "Pune",
    category: "CONCERT",
    ticketPrice: 10000,
  });

  return {
    concert,
    conference,
    jazz,
    festival,
  };
}

async function searchEventsAs(query = {}, role = "USER") {
  const { token } = await createAuthenticatedUser(role);

  return request(app)
    .get("/api/events/search")
    .set("Authorization", `Bearer ${token}`)
    .query(query);
}

async function updateEventAs(id, data, role = "ADMIN") {
  const { token } = await createAuthenticatedUser(role);

  return request(app)
    .put(`/api/events/${id}`)
    .set("Authorization", `Bearer ${token}`)
    .send(data);
}

function buildUpdatedEventData() {
  return {
    eventCode: `${eventData.eventCode}-updated`,
    name: "Updated Sports Event",
    venue: "Mumbai",
    category: "SPORTS",
    dateTime: new Date(Date.now() + 3 * 86400000).toISOString(),
    ticketPrice: 75000,
  };
}

async function deleteEventAs(id, role = "ADMIN") {
  const { token } = await createAuthenticatedUser(role);

  return request(app)
    .delete(`/api/events/${id}`)
    .set("Authorization", `Bearer ${token}`);
}

function bookTickets(eventId, token, tickets) {
  return request(app)
    .post(`/api/events/${eventId}/book`)
    .set("Authorization", `Bearer ${token}`)
    .send({ tickets });
}

function addSeatsRequest(eventId, token, seats) {
  return request(app)
    .post(`/api/events/${eventId}/add-seats`)
    .set("Authorization", `Bearer ${token}`)
    .send({ seats });
}

describe("POST /api/events", () => {
  it("should reject unauthenticated event creation", async () => {
    const response = await request(app).post("/api/events").send(eventData);

    expect(response.status).toBe(401);

    const event = await prisma.event.findUnique({
      where: {
        eventCode: eventData.eventCode,
      },
    });

    expect(event).toBeNull();
  });

  it("should reject an invalid JWT", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", "Bearer invalid-token")
      .send(eventData);

    expect(response.status).toBe(401);

    const event = await prisma.event.findUnique({
      where: {
        eventCode: eventData.eventCode,
      },
    });

    expect(event).toBeNull();
  });

  it("should reject event creation by a normal user", async () => {
    const { token } = await createAuthenticatedUser("USER");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(eventData);

    expect(response.status).toBe(403);

    const event = await prisma.event.findUnique({
      where: {
        eventCode: eventData.eventCode,
      },
    });

    expect(event).toBeNull();
  });

  it("should allow an admin to create an event", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(eventData);

    expect(response.status).toBe(201);

    expect(response.body.event.id).toEqual(expect.any(Number));

    expect(response.body.event).toMatchObject(eventData);

    const storedEvent = await prisma.event.findUnique({
      where: {
        eventCode: eventData.eventCode,
      },
    });

    expect(storedEvent).not.toBeNull();

    expect(storedEvent).toMatchObject({
      ...eventData,
      dateTime: new Date(eventData.dateTime),
    });
  });

  it("should reject an empty event code", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...eventData,
        eventCode: "",
      });

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("Invalid event code");

    const event = await prisma.event.findFirst({
      where: {
        name: eventData.name,
      },
    });

    expect(event).toBeNull();
  });

  it("should reject an empty event name", async () => {
    await expectInvalidEvent({ name: "" }, "Invalid event name");
  });

  it.each([
    [{ eventCode: undefined }, "Invalid event code"],
    [{ eventCode: 123 }, "Invalid event code"],
    [{ eventCode: "   " }, "Invalid event code"],

    [{ name: undefined }, "Invalid event name"],
    [{ name: 123 }, "Invalid event name"],

    [{ venue: "" }, "Invalid venue"],
    [{ venue: undefined }, "Invalid venue"],
    [{ venue: "   " }, "Invalid venue"],
    [{ venue: 123 }, "Invalid venue"],

    [{ category: "" }, "Invalid event category"],
    [{ category: undefined }, "Invalid event category"],
    [{ category: "   " }, "Invalid event category"],

    [{ dateTime: "invalid-date" }, "Invalid event date"],
    [{ dateTime: undefined }, "Invalid event date"],
    [{ dateTime: "2027-02-30T10:00:00Z" }, "Invalid event date"],

    [{ ticketPrice: -100 }, "Invalid ticket price"],
    [{ ticketPrice: 100.5 }, "Invalid ticket price"],
    [{ ticketPrice: undefined }, "Invalid ticket price"],
    [{ ticketPrice: "500" }, "Invalid ticket price"],
    [{ ticketPrice: 2147483648 }, "Invalid ticket price"],

    [{ seatsAvailable: -10 }, "Invalid available seats"],
    [{ seatsAvailable: undefined }, "Invalid available seats"],
    [{ seatsAvailable: 1.5 }, "Invalid available seats"],
    [{ seatsAvailable: "100" }, "Invalid available seats"],
    [{ seatsAvailable: 2147483648 }, "Invalid available seats"],
  ])("should reject invalid event data %j", async (overrides, message) => {
    await expectInvalidEvent(overrides, message);
  });

  it("should reject a duplicate event code", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    await prisma.event.create({
      data: {
        ...eventData,
        dateTime: new Date(eventData.dateTime),
      },
    });

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...eventData,
        name: "Another Event",
      });

    expect(response.status).toBe(409);

    expect(response.body.message).toBe("Event code already exists");

    const count = await prisma.event.count({
      where: {
        eventCode: eventData.eventCode,
      },
    });

    expect(count).toBe(1);
  });

  it("should prevent concurrent creation of duplicate event codes", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const responses = await Promise.all([
      request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send(eventData),

      request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send(eventData),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const count = await prisma.event.count({
      where: {
        eventCode: eventData.eventCode,
      },
    });

    expect(count).toBe(1);
  });

  it.each([
    ["zero available seats", { seatsAvailable: 0 }],
    ["zero ticket price", { ticketPrice: 0 }],
  ])("should allow an event with %s", async (_, overrides) => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...eventData,
        ...overrides,
      });

    expect(response.status).toBe(201);

    expect(response.body.event).toMatchObject(overrides);
  });

  it("should allow a ticket price of 49999", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...eventData,
        ticketPrice: 49999,
      });

    expect(response.status).toBe(201);
    expect(response.body.event.ticketPrice).toBe(49999);
  });

  it("should reject an expired JWT", async () => {
    const { user } = await createAuthenticatedUser("ADMIN");

    const expiredToken = jwt.sign(
      {
        sub: String(user.id),
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: -1,
        algorithm: "HS256",
      },
    );

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${expiredToken}`)
      .send(eventData);

    expect(response.status).toBe(401);

    const event = await prisma.event.findUnique({
      where: {
        eventCode: eventData.eventCode,
      },
    });

    expect(event).toBeNull();
  });

  it("should reject creation of an event in the past", async () => {
    await expectInvalidEvent(
      {
        dateTime: new Date(Date.now() - 86400000).toISOString(),
      },
      "Event date and time must be in the future",
    );
  });
});

describe("GET /api/events", () => {
  it("should reject unauthenticated event requests", async () => {
    const response = await request(app).get("/api/events");

    expect(response.status).toBe(401);
  });

  it.each(["USER", "ADMIN"])(
    "should return events for an authenticated user",
    async (role) => {
      const { token } = await createAuthenticatedUser(role);

      const firstEvent = await createStoredEvent(
        "first",
        new Date(Date.now() + 86400000),
      );

      const secondEvent = await createStoredEvent(
        "second",
        new Date(Date.now() + 172800000),
      );

      const response = await request(app)
        .get("/api/events")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);

      expect(response.body.events).toHaveLength(2);

      expect(response.body.events).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: firstEvent.id,
            eventCode: firstEvent.eventCode,
          }),
          expect.objectContaining({
            id: secondEvent.id,
            eventCode: secondEvent.eventCode,
          }),
        ]),
      );
    },
  );

  it("should return only upcoming events", async () => {
    const { token } = await createAuthenticatedUser("USER");

    const upcomingEvent = await createStoredEvent(
      "upcoming",
      new Date(Date.now() + 86400000),
    );

    const pastEvent = await createStoredEvent(
      "past",
      new Date(Date.now() - 86400000),
    );

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);

    const eventIds = response.body.events.map((event) => event.id);

    expect(eventIds).toContain(upcomingEvent.id);

    expect(eventIds).not.toContain(pastEvent.id);

    expect(response.body.events).toHaveLength(1);
  });

  it("should return an empty array when no upcoming events exist", async () => {
    const { token } = await createAuthenticatedUser("USER");

    await createStoredEvent("past", new Date(Date.now() - 86400000));

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);

    expect(response.body.events).toEqual([]);
  });
});

describe("GET /api/events/search", () => {
  it("should reject unauthenticated search requests", async () => {
    const response = await request(app).get("/api/events/search");

    expect(response.status).toBe(401);
  });

  it.each([
    ["name", { name: "concert" }, ["concert"]],
    ["venue", { venue: "pune" }, ["concert", "conference"]],
    ["category", { category: "concert" }, ["concert", "jazz", "festival"]],
  ])("should search upcoming events by %s", async (_, query, expectedKeys) => {
    const fixtures = await createSearchFixtures();

    const response = await searchEventsAs(query);

    expect(response.status).toBe(200);

    const expectedIds = expectedKeys.map((key) => fixtures[key].id);

    const actualIds = response.body.events.map((event) => event.id);

    expect(actualIds).toHaveLength(expectedIds.length);

    expect(actualIds).toEqual(expect.arrayContaining(expectedIds));
  });

  it("should return an empty array when no events match", async () => {
    await createSearchFixtures();

    const response = await searchEventsAs({
      name: "nonexistent-event",
    });

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([]);
  });

  it("should return all upcoming events without filters", async () => {
    const fixtures = await createSearchFixtures();

    const response = await searchEventsAs({}, "ADMIN");

    expect(response.status).toBe(200);

    const actualIds = response.body.events.map((event) => event.id);

    const expectedIds = Object.values(fixtures).map((event) => event.id);

    expect(actualIds).toHaveLength(4);

    expect(actualIds).toEqual(expect.arrayContaining(expectedIds));
  });

  it("should search events within a date range", async () => {
    const { concert, conference } = await createSearchFixtures();

    const response = await searchEventsAs({
      startDate: concert.dateTime.toISOString(),
      endDate: conference.dateTime.toISOString(),
    });

    expect(response.status).toBe(200);

    const eventIds = response.body.events.map((event) => event.id);

    expect(eventIds).toHaveLength(2);

    expect(eventIds).toEqual(
      expect.arrayContaining([concert.id, conference.id]),
    );
  });

  it("should search events within a price range", async () => {
    const { conference, jazz } = await createSearchFixtures();

    const response = await searchEventsAs({
      minPrice: 30000,
      maxPrice: 50000,
    });

    expect(response.status).toBe(200);

    const eventIds = response.body.events.map((event) => event.id);

    expect(eventIds).toHaveLength(2);

    expect(eventIds).toEqual(expect.arrayContaining([conference.id, jazz.id]));
  });

  it("should apply multiple search filters together", async () => {
    const { conference, jazz } = await createSearchFixtures();

    const response = await searchEventsAs({
      category: "concert",
      startDate: conference.dateTime.toISOString(),
      maxPrice: 50000,
    });

    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(1);

    expect(response.body.events[0].id).toBe(jazz.id);
  });

  it.each([
    [{ startDate: "invalid-date" }, "Invalid start date"],
    [
      { startDate: "2030-12-31T00:00:00Z", endDate: "2030-01-01T00:00:00Z" },
      "Invalid date range",
    ],
    [{ minPrice: -100 }, "Invalid minimum price"],
    [{ maxPrice: "invalid" }, "Invalid maximum price"],
    [{ minPrice: 50000, maxPrice: 10000 }, "Invalid price range"],
  ])("should reject invalid search filters %j", async (query, message) => {
    const response = await searchEventsAs(query);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(message);
  });

  it("should find events created with surrounding category whitespace", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const createResponse = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...eventData,
        category: " CONCERT ",
      });

    expect(createResponse.status).toBe(201);

    const response = await request(app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${token}`)
      .query({ category: "CONCERT" });

    expect(response.status).toBe(200);

    expect(response.body.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: createResponse.body.event.id,
          category: "CONCERT",
        }),
      ]),
    );
  });
});

describe("PUT /api/events/:id", () => {
  it("should reject unauthenticated event updates", async () => {
    const event = await createStoredEvent(
      "original",
      new Date(Date.now() + 86400000),
    );

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .send(buildUpdatedEventData());

    expect(response.status).toBe(401);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent).toEqual(event);
  });

  it("should reject event updates by normal users", async () => {
    const event = await createStoredEvent(
      "original",
      new Date(Date.now() + 86400000),
    );

    const response = await updateEventAs(
      event.id,
      buildUpdatedEventData(),
      "USER",
    );

    expect(response.status).toBe(403);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent).toEqual(event);
  });

  it.each([
    ["a new event code", false],
    ["the existing event code", true],
  ])(
    "should allow an admin to update an event with %s",
    async (_, retainEventCode) => {
      const event = await createStoredEvent(
        "original",
        new Date(Date.now() + 86400000),
      );

      const updatedData = buildUpdatedEventData();

      if (retainEventCode) {
        updatedData.eventCode = event.eventCode;
      }

      const response = await updateEventAs(event.id, updatedData);

      expect(response.status).toBe(200);

      expect(response.body.event).toMatchObject({
        id: event.id,
        ...updatedData,
        seatsAvailable: event.seatsAvailable,
      });

      const storedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(storedEvent).toMatchObject({
        id: event.id,
        ...updatedData,
        dateTime: new Date(updatedData.dateTime),
        createdAt: event.createdAt,
        seatsAvailable: event.seatsAvailable,
      });
    },
  );

  it.each(["abc", "2147483648"])(
    "should reject invalid event ID %s",
    async (id) => {
      const response = await updateEventAs(id, buildUpdatedEventData());

      expect(response.status).toBe(400);

      expect(response.body.message).toBe("Invalid event ID");
    },
  );

  it("should reject updating a nonexistent event", async () => {
    const event = await createStoredEvent(
      "deleted",
      new Date(Date.now() + 86400000),
    );

    await prisma.event.delete({
      where: { id: event.id },
    });

    const response = await updateEventAs(event.id, buildUpdatedEventData());

    expect(response.status).toBe(404);

    expect(response.body.message).toBe("Event not found");
  });

  it.each([
    [{ eventCode: "" }, "Invalid event code"],

    [{ name: undefined }, "Invalid event name"],

    [{ venue: "" }, "Invalid venue"],

    [{ category: "" }, "Invalid event category"],

    [{ dateTime: "invalid-date" }, "Invalid event date"],

    [{ ticketPrice: -100 }, "Invalid ticket price"],
  ])("should reject invalid event updates %j", async (overrides, message) => {
    const event = await createStoredEvent(
      "original",
      new Date(Date.now() + 86400000),
    );

    const updatedData = {
      ...buildUpdatedEventData(),
      ...overrides,
    };

    const response = await updateEventAs(event.id, updatedData);

    expect(response.status).toBe(400);

    expect(response.body.message).toBe(message);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent).toEqual(event);
  });

  it("should reject updating an event with another event's code", async () => {
    const firstEvent = await createStoredEvent(
      "first",
      new Date(Date.now() + 86400000),
    );

    const secondEvent = await createStoredEvent(
      "second",
      new Date(Date.now() + 172800000),
    );

    const updatedData = {
      ...buildUpdatedEventData(),
      eventCode: secondEvent.eventCode,
    };

    const response = await updateEventAs(firstEvent.id, updatedData);

    expect(response.status).toBe(409);

    expect(response.body.message).toBe("Event code already exists");

    const storedFirstEvent = await prisma.event.findUnique({
      where: { id: firstEvent.id },
    });

    const storedSecondEvent = await prisma.event.findUnique({
      where: { id: secondEvent.id },
    });

    expect(storedFirstEvent).toEqual(firstEvent);
    expect(storedSecondEvent).toEqual(secondEvent);
  });

  it("should reject event updates without a request body", async () => {
    const event = await createStoredEvent(
      "original",
      new Date(Date.now() + 86400000),
    );

    const { token } = await createAuthenticatedUser("ADMIN");

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("Invalid event code");

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent).toEqual(event);
  });

  it("should reject rescheduling an event to the past", async () => {
    const event = await createStoredEvent(
      "original",
      new Date(Date.now() + 86400000),
    );

    const response = await updateEventAs(event.id, {
      ...buildUpdatedEventData(),
      dateTime: new Date(Date.now() - 86400000).toISOString(),
    });

    expect(response.status).toBe(400);

    expect(response.body.message).toBe(
      "Event date and time must be in the future",
    );

    const storedEvent = await prisma.event.findUnique({
      where: {
        id: event.id,
      },
    });

    expect(storedEvent).toEqual(event);
  });
});

describe("DELETE /api/events/:id", () => {
  it("should reject unauthenticated event deletion", async () => {
    const event = await createStoredEvent(
      "original",
      new Date(Date.now() + 86400000),
    );

    const response = await request(app).delete(`/api/events/${event.id}`);

    expect(response.status).toBe(401);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent).toEqual(event);
  });

  it("should reject event deletion by normal users", async () => {
    const event = await createStoredEvent(
      "original",
      new Date(Date.now() + 86400000),
    );

    const response = await deleteEventAs(event.id, "USER");

    expect(response.status).toBe(403);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent).toEqual(event);
  });

  it("should allow an admin to delete an event", async () => {
    const event = await createStoredEvent(
      "original",
      new Date(Date.now() + 86400000),
    );

    const anotherEvent = await createStoredEvent(
      "another",
      new Date(Date.now() + 172800000),
    );

    const response = await deleteEventAs(event.id);

    expect(response.status).toBe(204);
    expect(response.text).toBe("");

    const deletedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(deletedEvent).toBeNull();

    const remainingEvent = await prisma.event.findUnique({
      where: { id: anotherEvent.id },
    });

    expect(remainingEvent).toEqual(anotherEvent);
  });

  it.each(["abc", "0"])(
    "should reject deletion with invalid event ID %s",
    async (id) => {
      const response = await deleteEventAs(id);

      expect(response.status).toBe(400);

      expect(response.body.message).toBe("Invalid event ID");
    },
  );

  it("should return 404 when deleting a nonexistent event", async () => {
    const event = await createStoredEvent(
      "deleted",
      new Date(Date.now() + 86400000),
    );

    await prisma.event.delete({
      where: { id: event.id },
    });

    const response = await deleteEventAs(event.id);

    expect(response.status).toBe(404);

    expect(response.body.message).toBe("Event not found");
  });

  it.each([0, 50, 150, -1, 1.5])(
    "should reject directly updating available seats to %s",
    async (seatsAvailable) => {
      const event = await createStoredEvent(
        "original",
        new Date(Date.now() + 86400000),
        { seatsAvailable: 100 },
      );

      const response = await updateEventAs(event.id, {
        ...buildUpdatedEventData(),
        seatsAvailable,
      });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Available seats cannot be updated directly",
      );

      const storedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(storedEvent).toEqual(event);
    },
  );

  it("should reject deleting an event with existing bookings", async () => {
    const { user, token } = await createAuthenticatedUser(
      "USER",
      `booking-${email}`,
    );

    const event = await createStoredEvent(
      "booking",
      new Date(Date.now() + 86400000),
      { seatsAvailable: 100 },
    );

    const bookingResponse = await bookTickets(event.id, token, 2);

    expect(bookingResponse.status).toBe(201);

    const bookingId = bookingResponse.body.booking.id;

    const response = await deleteEventAs(event.id);

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "Cannot delete an event with existing bookings",
    );

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent).not.toBeNull();
    expect(storedEvent.seatsAvailable).toBe(98);

    const storedBooking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    expect(storedBooking).not.toBeNull();
    expect(storedBooking).toMatchObject({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      status: "CONFIRMED",
    });
  });
});

describe("POST /api/events/:id/book", () => {
  it("should reject unauthenticated ticket booking", async () => {
    const event = await createStoredEvent(
      "booking",
      new Date(Date.now() + 86400000),
    );

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .send({ tickets: 2 });

    expect(response.status).toBe(401);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.seatsAvailable).toBe(event.seatsAvailable);

    expect(
      await prisma.booking.count({
        where: { eventId: event.id },
      }),
    ).toBe(0);
  });

  it.each([
    ["USER", 2],
    ["ADMIN", 5],
  ])("should allow a %s to book %i tickets", async (role, tickets) => {
    const { user, token } = await createAuthenticatedUser(role);

    const event = await createStoredEvent(
      "booking",
      new Date(Date.now() + 86400000),
      {
        seatsAvailable: 5,
        ticketPrice: 50000,
      },
    );

    const beforeBooking = Date.now();

    const response = await bookTickets(event.id, token, tickets);

    expect(response.status).toBe(201);

    expect(response.body.booking).toMatchObject({
      id: expect.any(Number),
      userId: user.id,
      eventId: event.id,
      tickets,
      totalPrice: String(50000 * tickets),
      status: "CONFIRMED",
    });

    const booking = await prisma.booking.findUnique({
      where: {
        id: response.body.booking.id,
      },
    });

    expect(booking).not.toBeNull();
    expect(booking.userId).toBe(user.id);
    expect(booking.eventId).toBe(event.id);
    expect(booking.tickets).toBe(tickets);
    expect(booking.status).toBe("CONFIRMED");

    expect(booking.totalPrice.toString()).toBe(String(50000 * tickets));

    expect(booking.bookedAt.getTime()).toBeGreaterThanOrEqual(beforeBooking);

    expect(booking.bookedAt.getTime()).toBeLessThanOrEqual(Date.now());

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.seatsAvailable).toBe(5 - tickets);
  });

  it.each([0, -1, 1.5, "2", undefined])(
    "should reject invalid ticket quantity %j",
    async (tickets) => {
      const { token } = await createAuthenticatedUser("USER");

      const event = await createStoredEvent(
        "invalid-quantity",
        new Date(Date.now() + 86400000),
      );

      const response = await bookTickets(event.id, token, tickets);

      expect(response.status).toBe(400);

      expect(response.body.message).toBe("Invalid ticket quantity");

      const storedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(storedEvent.seatsAvailable).toBe(event.seatsAvailable);

      expect(
        await prisma.booking.count({
          where: { eventId: event.id },
        }),
      ).toBe(0);
    },
  );

  it("should reject booking with an invalid event ID", async () => {
    const { token } = await createAuthenticatedUser("USER");

    const response = await bookTickets("abc", token, 2);

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("Invalid event ID");
  });

  it("should reject booking for a nonexistent event", async () => {
    const { token } = await createAuthenticatedUser("USER");

    const event = await createStoredEvent(
      "deleted",
      new Date(Date.now() + 86400000),
    );

    await prisma.event.delete({
      where: { id: event.id },
    });

    const response = await bookTickets(event.id, token, 2);

    expect(response.status).toBe(404);

    expect(response.body.message).toBe("Event not found");
  });

  it("should reject booking for a past event", async () => {
    const { token } = await createAuthenticatedUser("USER");

    const event = await createStoredEvent(
      "past",
      new Date(Date.now() - 86400000),
    );

    const response = await bookTickets(event.id, token, 2);

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("Event has already started");

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.seatsAvailable).toBe(event.seatsAvailable);

    expect(
      await prisma.booking.count({
        where: { eventId: event.id },
      }),
    ).toBe(0);
  });

  it.each([
    [1, 2],
    [0, 1],
  ])(
    "should reject booking when %i seats exist and %i are requested",
    async (seatsAvailable, tickets) => {
      const { token } = await createAuthenticatedUser("USER");

      const event = await createStoredEvent(
        "insufficient-seats",
        new Date(Date.now() + 86400000),
        { seatsAvailable },
      );

      const response = await bookTickets(event.id, token, tickets);

      expect(response.status).toBe(409);

      expect(response.body.message).toBe("Insufficient available seats");

      const storedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(storedEvent.seatsAvailable).toBe(seatsAvailable);

      expect(
        await prisma.booking.count({
          where: { eventId: event.id },
        }),
      ).toBe(0);
    },
  );

  it.each([
    [3, [201, 409], 2, 1],
    [4, [201, 201], 4, 0],
  ])(
    "should handle concurrent bookings with %i available seats",
    async (
      seatsAvailable,
      expectedStatuses,
      expectedTickets,
      expectedRemainingSeats,
    ) => {
      const { token } = await createAuthenticatedUser("USER");

      const event = await createStoredEvent(
        "concurrent-booking",
        new Date(Date.now() + 86400000),
        { seatsAvailable },
      );

      const responses = await Promise.all([
        bookTickets(event.id, token, 2),
        bookTickets(event.id, token, 2),
      ]);

      const statuses = responses
        .map((response) => response.status)
        .sort((a, b) => a - b);

      expect(statuses).toEqual(expectedStatuses);

      const bookings = await prisma.booking.findMany({
        where: {
          eventId: event.id,
        },
      });

      expect(bookings).toHaveLength(expectedTickets / 2);

      const totalBookedTickets = bookings.reduce(
        (sum, booking) => sum + booking.tickets,
        0,
      );

      expect(totalBookedTickets).toBe(expectedTickets);

      const storedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(storedEvent.seatsAvailable).toBe(expectedRemainingSeats);

      expect(storedEvent.seatsAvailable + totalBookedTickets).toBe(
        seatsAvailable,
      );
    },
  );

  it("should restore seats if booking creation fails", async () => {
    const { user } = await createAuthenticatedUser("USER");

    const event = await createStoredEvent(
      "rollback",
      new Date(Date.now() + 86400000),
      { seatsAvailable: 5 },
    );

    await prisma.user.delete({
      where: { id: user.id },
    });

    await expect(bookEvent(String(event.id), user.id, 2)).rejects.toMatchObject(
      {
        code: "P2003",
      },
    );

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.seatsAvailable).toBe(5);

    expect(
      await prisma.booking.count({
        where: { eventId: event.id },
      }),
    ).toBe(0);
  });
});

describe("POST /api/events/:id/add-seats", () => {
  it("should reject unauthenticated seat additions", async () => {
    const event = await createStoredEvent(
      "add-seats",
      new Date(Date.now() + 86400000),
    );

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .send({ seats: 50 });

    expect(response.status).toBe(401);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.seatsAvailable).toBe(event.seatsAvailable);
  });

  it("should reject seat additions by normal users", async () => {
    const { token } = await createAuthenticatedUser("USER");

    const event = await createStoredEvent(
      "add-seats",
      new Date(Date.now() + 86400000),
    );

    const response = await addSeatsRequest(event.id, token, 50);

    expect(response.status).toBe(403);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.seatsAvailable).toBe(event.seatsAvailable);
  });

  it("should allow an admin to increase available seats", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const event = await createStoredEvent(
      "add-seats",
      new Date(Date.now() + 86400000),
      { seatsAvailable: 100 },
    );

    const response = await addSeatsRequest(event.id, token, 50);

    expect(response.status).toBe(200);

    expect(response.body.event).toMatchObject({
      id: event.id,
      seatsAvailable: 150,
    });

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent).toMatchObject({
      id: event.id,
      eventCode: event.eventCode,
      ticketPrice: event.ticketPrice,
      seatsAvailable: 150,
    });
  });

  it.each([0, -10, 2.5, "50", undefined, 2147483648])(
    "should reject invalid seat quantity %j",
    async (seats) => {
      const { token } = await createAuthenticatedUser("ADMIN");

      const event = await createStoredEvent(
        "invalid-seats",
        new Date(Date.now() + 86400000),
        { seatsAvailable: 100 },
      );

      const response = await addSeatsRequest(event.id, token, seats);

      expect(response.status).toBe(400);

      expect(response.body.message).toBe("Invalid seat quantity");

      const storedEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });

      expect(storedEvent.seatsAvailable).toBe(100);
    },
  );

  it("should reject adding seats with an invalid event ID", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const response = await addSeatsRequest("abc", token, 50);

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("Invalid event ID");
  });

  it("should reject adding seats to a nonexistent event", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const event = await createStoredEvent(
      "deleted",
      new Date(Date.now() + 86400000),
    );

    await prisma.event.delete({
      where: { id: event.id },
    });

    const response = await addSeatsRequest(event.id, token, 50);

    expect(response.status).toBe(404);

    expect(response.body.message).toBe("Event not found");
  });

  it("should reject additions exceeding maximum seat capacity", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const event = await createStoredEvent(
      "maximum-seats",
      new Date(Date.now() + 86400000),
      { seatsAvailable: 2147483646 },
    );

    const response = await addSeatsRequest(event.id, token, 2);

    expect(response.status).toBe(409);

    expect(response.body.message).toBe("Maximum seat capacity exceeded");

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.seatsAvailable).toBe(2147483646);
  });

  it("should correctly handle concurrent seat additions", async () => {
    const { token } = await createAuthenticatedUser("ADMIN");

    const event = await createStoredEvent(
      "concurrent-seats",
      new Date(Date.now() + 86400000),
      { seatsAvailable: 100 },
    );

    const responses = await Promise.all([
      addSeatsRequest(event.id, token, 50),
      addSeatsRequest(event.id, token, 30),
    ]);

    expect(responses.map((response) => response.status)).toEqual([200, 200]);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.seatsAvailable).toBe(180);
  });
});
