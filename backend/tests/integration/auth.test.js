import { describe, it, expect, beforeEach, afterEach, afterAll } from "vitest";

import request from "supertest";
import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import app from "../../src/app.js";
import prisma from "../../src/config/database.js";
import jwt from "jsonwebtoken";
let email;
let invalidEmail;

beforeEach(() => {
  email = `${randomUUID()}@example.com`;
  invalidEmail = `invalid-${randomUUID()}`;
});

afterEach(async () => {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [email, invalidEmail],
      },
    },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Post /api/auth/register", () => {
  it("should register new user successfully", async () => {
    const userData = {
      name: "Test user",
      email,
      password: "Password123",
    };

    const response = await request(app)
      .post("/api/auth/register")
      .send(userData);
    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe(email);

    const user = await prisma.user.findUnique({
      where: { email },
    });

    expect(user).not.toBeNull();
    expect(await bcrypt.compare(userData.password, user.passwordHash)).toBe(
      true,
    );

    expect(response.body.user).not.toHaveProperty("passwordHash");
  });

  it.each([
    ["empty name", { name: "" }],
    ["missing name", { name: undefined }],
    ["short password", { password: "123" }],
    ["missing password", { password: undefined }],
    ["oversized password", { password: "a".repeat(73) }],
  ])("should reject registration with %s", async (_, overrides) => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email,
        password: "Password123",
        ...overrides,
      });

    expect(response.status).toBe(400);

    const user = await prisma.user.findUnique({
      where: { email },
    });

    expect(user).toBeNull();
  });

  it("should reject an invalid email", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Test User",
      email: invalidEmail,
      password: "Password123",
    });

    expect(response.status).toBe(400);

    const user = await prisma.user.findUnique({
      where: { email: invalidEmail },
    });

    expect(user).toBeNull();
  });

  it("should reject registration with an existing email", async () => {
    await prisma.user.create({
      data: {
        name: "Existing User",
        email,
        passwordHash: await bcrypt.hash("Password123", 10),
      },
    });

    const response = await request(app).post("/api/auth/register").send({
      name: "Another User",
      email,
      password: "AnotherPassword123",
    });

    expect(response.status).toBe(409);

    const count = await prisma.user.count({
      where: { email },
    });

    expect(count).toBe(1);
  });

  it("should prevent concurrent duplicate registrations", async () => {
    const userData = {
      name: "Test User",
      email,
      password: "Password123",
    };

    const responses = await Promise.all([
      request(app).post("/api/auth/register").send(userData),

      request(app).post("/api/auth/register").send(userData),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const count = await prisma.user.count({
      where: { email },
    });

    expect(count).toBe(1);
  });
});

async function createTestUser(role = "USER") {
  return prisma.user.create({
    data: {
      name: "Test User",
      email,
      passwordHash: await bcrypt.hash("Password123", 10),
      role,
    },
  });
}

describe("POST /api/auth/login", () => {
  it.each(["USER", "ADMIN"])(
    "should authenticate a valid user and return a JWT",
    async (role) => {
      const user = await createTestUser(role);

      const response = await request(app).post("/api/auth/login").send({
        email,
        password: "Password123",
      });

      expect(response.status).toBe(200);
      expect(response.body.token).toBeDefined();

      const payload = jwt.verify(response.body.token, process.env.JWT_SECRET);

      expect(payload.sub).toBe(String(user.id));
      expect(payload.role).toBe(role);
      expect(payload.exp).toBeGreaterThan(payload.iat);

      expect(response.body.user.role).toBe(role);

      expect(response.body.user).not.toHaveProperty("passwordHash");
    },
  );

  it("should reject an incorrect password", async () => {
    await createTestUser();

    const response = await request(app).post("/api/auth/login").send({
      email,
      password: "WrongPassword",
    });

    expect(response.status).toBe(401);

    expect(response.body.message).toBe("Invalid email or password");

    expect(response.body).not.toHaveProperty("token");
  });

  it("should reject a nonexistent user", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email,
      password: "Password123",
    });

    expect(response.status).toBe(401);

    expect(response.body.message).toBe("Invalid email or password");

    expect(response.body).not.toHaveProperty("token");
  });

  it.each([
    ["missing email", { email: undefined }],
    ["invalid email", { email: "invalid-email" }],
    ["missing password", { password: undefined }],
    ["empty password", { password: "" }],
    ["oversized password", { password: "a".repeat(73) }],
  ])("should reject login with %s", async (_, overrides) => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email,
        password: "Password123",
        ...overrides,
      });

    expect(response.status).toBe(400);

    expect(response.body).not.toHaveProperty("token");
  });
});
