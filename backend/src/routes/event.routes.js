import { Router } from "express";

import { authenticate } from "../middlewares/authenticate.js";
import { requireAdmin } from "../middlewares/authorize.js";
import { createBooking } from "../controllers/booking.controller.js";
import {
  addEvent,
  getEvents,
  search,
  editEvent,
  removeEvent,
  addEventSeats,
} from "../controllers/event.controller.js";

import { errorHandler } from "../middlewares/errorHandler.js";

const router = Router();

router.post("/", authenticate, requireAdmin, addEvent);

router.get("/", authenticate, getEvents);

router.get("/search", authenticate, search);

router.put("/:id", authenticate, requireAdmin, editEvent);

router.delete("/:id", authenticate, requireAdmin, removeEvent);

router.post("/:id/book", authenticate, createBooking);

router.post("/:id/add-seats", authenticate, requireAdmin, addEventSeats);

router.use(errorHandler);

export default router;
