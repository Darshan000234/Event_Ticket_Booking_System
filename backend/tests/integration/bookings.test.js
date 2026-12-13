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

function cancelBookingRequest(bookingId, token) {
  return request(app)
    .post(`/api/bookings/${bookingId}/cancel`)
    .set("Authorization", `Bearer ${token}`);
}

async function createTestUser(suffix, role = "USER") {
  const user = await prisma.user.create({
    data: {
      name: "Test User",
      email: `${testPrefix}-${suffix}@example.com`,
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

async function createCancellationFixture(eventOverrides = {}) {
  const { user, token } = await createTestUser("owner");

  const event = await createTestEvent("cancellation", {
    seatsAvailable: 3,
    ...eventOverrides,
  });

  const booking = await createStoredBooking(user.id, event, {
    bookedAt: new Date(Date.now() - 172800000),
  });

  return { user, token, event, booking };
}

async function expectCancellationState(
  booking,
  event,
  expectedStatus,
  expectedSeats,
) {
  const storedBooking = await prisma.booking.findUnique({
    where: { id: booking.id },
  });

  expect(storedBooking).not.toBeNull();

  expect(storedBooking).toMatchObject({
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    bookedAt: booking.bookedAt,
    status: expectedStatus,
  });

  expect(storedBooking.totalPrice.toString()).toBe(
    booking.totalPrice.toString(),
  );

  const storedEvent = await prisma.event.findUnique({
    where: { id: event.id },
  });

  expect(storedEvent.seatsAvailable).toBe(expectedSeats);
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

describe("POST /api/bookings/:id/cancel", () => {
  it("should reject unauthenticated cancellation", async () => {
    const { booking, event } = await createCancellationFixture();

    const response = await request(app).post(
      `/api/bookings/${booking.id}/cancel`,
    );

    expect(response.status).toBe(401);

    await expectCancellationState(booking, event, "CONFIRMED", 3);
  });

  it.each(["USER", "ADMIN"])(
    "should reject cancellation by another %s",
    async (role) => {
      const { booking, event } = await createCancellationFixture();

      const { token } = await createTestUser("another", role);

      const response = await cancelBookingRequest(booking.id, token);

      expect(response.status).toBe(403);

      await expectCancellationState(booking, event, "CONFIRMED", 3);
    },
  );

  it("should allow the booking owner to cancel and restore seats", async () => {
    const { booking, event, token } = await createCancellationFixture();

    const response = await cancelBookingRequest(booking.id, token);

    expect(response.status).toBe(200);

    expect(response.body.booking).toMatchObject({
      id: booking.id,
      userId: booking.userId,
      eventId: event.id,
      tickets: 2,
      totalPrice: booking.totalPrice.toString(),
      status: "CANCELLED",
    });

    await expectCancellationState(booking, event, "CANCELLED", 5);
  });

  it("should reject cancellation with an invalid booking ID", async () => {
    const { token } = await createTestUser("owner");

    const response = await cancelBookingRequest("abc", token);

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("Invalid booking ID");
  });

  it("should reject cancellation of a nonexistent booking", async () => {
    const { booking, event, token } = await createCancellationFixture();

    await prisma.booking.delete({
      where: { id: booking.id },
    });

    const response = await cancelBookingRequest(booking.id, token);

    expect(response.status).toBe(404);

    expect(response.body.message).toBe("Booking not found");

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.seatsAvailable).toBe(3);
  });

  it("should reject cancellation after the event has started", async () => {
    const { booking, event, token } = await createCancellationFixture({
      dateTime: new Date(Date.now() - 86400000),
    });

    const response = await cancelBookingRequest(booking.id, token);

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("Event has already started");

    await expectCancellationState(booking, event, "CONFIRMED", 3);
  });

  it("should prevent cancelling the same booking twice", async () => {
    const { booking, event, token } = await createCancellationFixture();

    const firstResponse = await cancelBookingRequest(booking.id, token);

    const secondResponse = await cancelBookingRequest(booking.id, token);

    expect(firstResponse.status).toBe(200);
    expect(secondResponse.status).toBe(409);

    expect(secondResponse.body.message).toBe("Booking already cancelled");

    await expectCancellationState(booking, event, "CANCELLED", 5);
  });

  it("should restore seats only once during concurrent cancellation", async () => {
    const { booking, event, token } = await createCancellationFixture();

    const responses = await Promise.all([
      cancelBookingRequest(booking.id, token),
      cancelBookingRequest(booking.id, token),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([200, 409]);

    await expectCancellationState(booking, event, "CANCELLED", 5);
  });

  it("should roll back cancellation when seat restoration exceeds capacity", async () => {
    const { booking, event, token } = await createCancellationFixture({
      seatsAvailable: 2147483646,
    });

    const response = await cancelBookingRequest(booking.id, token);

    expect(response.status).toBe(409);

    expect(response.body.message).toBe("Maximum seat capacity exceeded");

    await expectCancellationState(booking, event, "CONFIRMED", 2147483646);
  });

  it("should maintain correct availability during concurrent booking, cancellation and seat addition", async () => {
    const { booking, event, token } = await createCancellationFixture({
      seatsAvailable: 100,
    });

    const buyer = await createTestUser("buyer", "USER");
    const admin = await createTestUser("admin", "ADMIN");

    const [bookingResponse, cancellationResponse, additionResponse] =
      await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set("Authorization", `Bearer ${buyer.token}`)
          .send({ tickets: 5 }),

        cancelBookingRequest(booking.id, token),

        request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set("Authorization", `Bearer ${admin.token}`)
          .send({ seats: 50 }),
      ]);

    expect(bookingResponse.status).toBe(201);
    expect(cancellationResponse.status).toBe(200);
    expect(additionResponse.status).toBe(200);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.seatsAvailable).toBe(147);

    const cancelledBooking = await prisma.booking.findUnique({
      where: { id: booking.id },
    });

    expect(cancelledBooking.status).toBe("CANCELLED");

    const newBooking = await prisma.booking.findUnique({
      where: { id: bookingResponse.body.booking.id },
    });

    expect(newBooking).toMatchObject({
      userId: buyer.user.id,
      eventId: event.id,
      tickets: 5,
      status: "CONFIRMED",
    });

    expect(
      await prisma.booking.count({
        where: { eventId: event.id },
      }),
    ).toBe(2);
  });

  it("should preserve seat availability during concurrent event editing and booking", async () => {
    const event = await createTestEvent("concurrent-edit", {
      seatsAvailable: 100,
    });

    const buyer = await createTestUser("buyer", "USER");
    const admin = await createTestUser("admin", "ADMIN");

    const updatedData = {
      eventCode: event.eventCode,
      name: "Updated Event",
      venue: event.venue,
      category: event.category,
      dateTime: event.dateTime.toISOString(),
      ticketPrice: event.ticketPrice,
    };

    const [updateResponse, bookingResponse] = await Promise.all([
      request(app)
        .put(`/api/events/${event.id}`)
        .set("Authorization", `Bearer ${admin.token}`)
        .send(updatedData),

      request(app)
        .post(`/api/events/${event.id}/book`)
        .set("Authorization", `Bearer ${buyer.token}`)
        .send({ tickets: 5 }),
    ]);

    expect(updateResponse.status).toBe(200);
    expect(bookingResponse.status).toBe(201);

    const storedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });

    expect(storedEvent.name).toBe("Updated Event");
    expect(storedEvent.seatsAvailable).toBe(95);

    const storedBooking = await prisma.booking.findUnique({
      where: { id: bookingResponse.body.booking.id },
    });

    expect(storedBooking).toMatchObject({
      userId: buyer.user.id,
      eventId: event.id,
      tickets: 5,
      status: "CONFIRMED",
    });
  });
  
});
