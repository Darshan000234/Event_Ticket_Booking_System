import { describe, it, expect, beforeEach, afterEach, afterAll } from "vitest";

import request from "supertest";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";

import app from "../../src/app.js";
import prisma from "../../src/config/database.js";

let testPrefix;

beforeEach(() => {
  testPrefix = `booking-test-${randomUUID()}`;
});

afterEach(async () => {
  await prisma.booking.deleteMany({
    where: {
      event: {
        is: {
          eventCode: {
            startsWith: testPrefix,
          },
        },
      },
    },
  });

  await prisma.event.deleteMany({
    where: {
      eventCode: {
        startsWith: testPrefix,
      },
    },
  });

  await prisma.user.deleteMany({
    where: {
      email: {
        startsWith: testPrefix,
      },
    },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function createTestUser(suffix) {
  const user = await prisma.user.create({
    data: {
      name: "Test User",
      email: `${testPrefix}-${suffix}@example.com`,
      passwordHash: await bcrypt.hash("Password123", 4),
      role: "USER",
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

async function createTestEvent(suffix, overrides = {}) {
  return prisma.event.create({
    data: {
      eventCode: `${testPrefix}-${suffix}`,
      name: "Music Concert",
      venue: "Pune",
      category: "CONCERT",
      dateTime: new Date(Date.now() + 86400000),
      ticketPrice: 50000,
      seatsAvailable: 100,
      ...overrides,
    },
  });
}

async function createStoredBooking(userId, event, overrides = {}) {
  return prisma.booking.create({
    data: {
      userId,
      eventId: event.id,
      tickets: 2,
      totalPrice: String(event.ticketPrice * 2),
      status: "CONFIRMED",
      bookedAt: new Date(),
      ...overrides,
    },
  });
}

describe("GET /api/bookings/me", () => {
  it("should reject unauthenticated booking requests", async () => {
    const response = await request(app).get("/api/bookings/me");

    expect(response.status).toBe(401);
  });

  it("should return only the authenticated user's bookings", async () => {
    const { user, token } = await createTestUser("owner");

    const { user: anotherUser } = await createTestUser("another");

    const upcomingEvent = await createTestEvent("upcoming");

    const pastEvent = await createTestEvent("past", {
      dateTime: new Date(Date.now() - 86400000),
    });

    const confirmedBooking = await createStoredBooking(user.id, pastEvent, {
      bookedAt: new Date(Date.now() - 172800000),
    });

    const cancelledBooking = await createStoredBooking(user.id, upcomingEvent, {
      status: "CANCELLED",
    });

    await createStoredBooking(anotherUser.id, upcomingEvent);

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);

    expect(response.body.bookings).toHaveLength(2);

    expect(response.body.bookings).toMatchObject([
      {
        id: cancelledBooking.id,
        userId: user.id,
        eventId: upcomingEvent.id,
        tickets: 2,
        totalPrice: "100000",
        status: "CANCELLED",
        bookedAt: cancelledBooking.bookedAt.toISOString(),
        event: {
          id: upcomingEvent.id,
          name: upcomingEvent.name,
          venue: upcomingEvent.venue,
        },
      },
      {
        id: confirmedBooking.id,
        userId: user.id,
        eventId: pastEvent.id,
        tickets: 2,
        totalPrice: "100000",
        status: "CONFIRMED",
        bookedAt: confirmedBooking.bookedAt.toISOString(),
        event: {
          id: pastEvent.id,
          name: pastEvent.name,
          venue: pastEvent.venue,
        },
      },
    ]);
  });

  it("should return an empty array when the user has no bookings", async () => {
    const { token } = await createTestUser("owner");

    const { user: anotherUser } = await createTestUser("another");

    const event = await createTestEvent("event");

    await createStoredBooking(anotherUser.id, event);

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toEqual([]);
  });
  
});
