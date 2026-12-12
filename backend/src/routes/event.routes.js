import { Router } from "express";

import { authenticate } from "../middlewares/authenticate.js";
import { requireAdmin } from "../middlewares/authorize.js";
import { addEvent,getEvents } from "../controllers/event.controller.js";
import { errorHandler } from "../middlewares/errorHandler.js";

const router = Router();

router.post("/", authenticate, requireAdmin, addEvent);
router.get("/", authenticate, getEvents);

router.use(errorHandler);

export default router;
