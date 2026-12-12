import { Router } from "express";

import { authenticate } from "../middlewares/authenticate.js";

import { getBookings, cancelUserBooking } from "../controllers/booking.controller.js";

import { errorHandler } from "../middlewares/errorHandler.js";

const router = Router();

router.get("/me", authenticate, getBookings);
router.post("/:id/cancel", authenticate, cancelUserBooking);

router.use(errorHandler);

export default router;
