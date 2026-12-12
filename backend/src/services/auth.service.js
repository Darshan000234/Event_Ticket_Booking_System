import bcrypt from "bcrypt";
import prisma from "../config/database.js";
import jwt from "jsonwebtoken";
import { AppError } from "../errors/app.error.js";

export class AuthError extends AppError {

    constructor(statusCode, message) {

        super(statusCode, message);

        this.name = "AuthError";

    }

}

const PUBLIC_USER_FIELDS = {
    id: true,
    name: true,
    email: true,
    role: true
};

function isValidEmail(email) {
  return (
    typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  );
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
    throw new AuthError(400, "Invalid registration details");
  }
}

function validateLogin(userData) {

    const { email, password } = userData ?? {};

    if (
        !isValidEmail(email) ||
        typeof password !== "string" ||
        password.length === 0 ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        throw new AuthError(
            400,
            "Invalid login details"
        );
    }

}

export async function registerUser(userData) {
  validateRegistration(userData);

  const { name, email, password } = userData;

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    return await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash,
        role: "USER",
      },
      select: PUBLIC_USER_FIELDS,
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AuthError(409, "Email already registered");
    }

    throw error;
  }
}

export async function loginUser(userData) {
  validateLogin(userData);
  const { email, password } = userData ?? {};

  const user = await prisma.user.findUnique({
    where: {
      email: email.trim().toLowerCase(),
    },
    select: {
      ...PUBLIC_USER_FIELDS,
      passwordHash: true,
    },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AuthError(401, "Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

  const token = jwt.sign(
    {
      sub: String(user.id),
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      algorithm: "HS256",
    },
  );

  const { passwordHash, ...safeUser } = user;

  return {
    token,
    user: safeUser,
  };
}
