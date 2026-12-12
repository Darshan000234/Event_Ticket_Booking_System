import { Router } from "express";

import { authenticate } from "../middlewares/authenticate.js";

import { getBookings } from "../controllers/booking.controller.js";

import { errorHandler } from "../middlewares/errorHandler.js";

const router = Router();

router.get("/me", authenticate, getBookings);

router.use(errorHandler);

export default router;
