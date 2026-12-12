import express from "express";
import cors from "cors";

import authRouter from "./routes/auth.routes.js";
import eventRouter from "./routes/event.routes.js";

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL
}));

app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/events", eventRouter);

export default app;