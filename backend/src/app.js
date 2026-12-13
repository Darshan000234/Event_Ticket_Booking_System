import express from "express";
import cors from "cors";

import authRouter from "./routes/auth.routes.js";
import eventRouter from "./routes/event.routes.js";
import bookingRouter from "./routes/booking.routes.js";

import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL
}));

app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/events", eventRouter);
app.use("/api/bookings", bookingRouter);

app.use(errorHandler);

export default app;