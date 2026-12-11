import bcrypt from "bcrypt";
import prisma from "../config/database.js";

export class AuthError extends Error {

    constructor(statusCode, message) {
        super(message);
        this.name = "AuthError";
        this.statusCode = statusCode;
    }

}

function isValidEmail(email) {

    return typeof email === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

}

function validateRegistration(userData) {

    const { name, email, password } = userData ?? {};

    if (
        typeof name !== "string" ||
        !name.trim() ||
        !isValidEmail(email) ||
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        throw new AuthError(
            400,
            "Invalid registration details"
        );
    }

}

export async function registerUser(userData) {

    validateRegistration(userData);

    const { name, email, password } = userData;

    const passwordHash = await bcrypt.hash(password, 10);

    return prisma.user.create({
        data: {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            passwordHash,
            role: "USER"
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true
        }
    });

}