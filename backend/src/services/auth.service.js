import bcrypt from "bcrypt";
import prisma from "../config/database.js";

export class AuthError extends Error {

    constructor(statusCode, message) {
        super(message);
        this.name = "AuthError";
        this.statusCode = statusCode;
    }

}

export async function registerUser(userData) {

    const { name, email, password } = userData ?? {};

    if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        throw new AuthError(
            400,
            "Invalid registration details"
        );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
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

    return user;
}