import { Router } from "express";

import { authenticate } from "../middlewares/authenticate.js";

import { getBookings, cancelUserBooking } from "../controllers/booking.controller.js";


const router = Router();

router.get("/me", authenticate, getBookings);
router.post("/:id/cancel", authenticate, cancelUserBooking);


export default router;
