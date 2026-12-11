import {
    describe,
    it,
    expect,
    beforeEach,
    afterEach,
    afterAll
} from "vitest";

import request from "supertest";
import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import app from "../../src/app.js";
import prisma from "../../src/config/database.js";

let email;
let invalidEmail;

beforeEach(()=>{
    email = `${randomUUID()}@example.com`;
    invalidEmail = `invalid-${randomUUID()}`;
});

afterEach(async ()=>{
    await prisma.user.deleteMany({
        where : {
            email : {
                in : [email,invalidEmail]
            }
        }
    });
});

afterAll(async ()=>{
    await prisma.$disconnect();
});

describe("Post /api/auth/register",()=>{
    it("should register new user successfully",async ()=>{
        const userData = {
            name : "Test user",
            email,
            password : "Password123"
        }
        
        const response = await request(app).post("/api/auth/register").send(userData);
        expect(response.status).toBe(201);
        expect(response.body.user.email).toBe(email);

        const user = await prisma.user.findUnique({
            where : { email }
        });

        expect(user).not.toBeNull();
        expect(
            await bcrypt.compare(
                userData.password,
                user.passwordHash
            )
        ).toBe(true);

        expect(response.body.user).not.toHaveProperty("passwordHash");
    });
});