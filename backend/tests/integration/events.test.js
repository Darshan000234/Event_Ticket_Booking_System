import { describe, it, expect, beforeEach, afterEach, afterAll } from "vitest";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import request from "supertest";
import { randomUUID } from "node:crypto";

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
  await prisma.event.deleteMany({
    where: {
      OR: [{ eventCode: eventData.eventCode }, { name: eventData.name }],
    },
  });

  await prisma.user.deleteMany({
    where: { email },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function createAuthenticatedUser(role) {
  const user = await prisma.user.create({
    data: {
      name: "Test User",
      email,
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
            ...overrides
        });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(message);

    const event = await prisma.event.findFirst({
        where: {
            OR: [
                { eventCode: eventData.eventCode },
                { name: eventData.name }
            ]
        }
    });

    expect(event).toBeNull();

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
            eventCode: ""
        });

    expect(response.status).toBe(400);

    expect(response.body.message)
        .toBe("Invalid event code");

    const event = await prisma.event.findFirst({
        where: {
            name: eventData.name
        }
    });

    expect(event).toBeNull();

  });
  it("should reject an empty event name", async () => {

    await expectInvalidEvent(
        { name: "" },
        "Invalid event name"
    );

});
});

