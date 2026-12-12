import { Router } from "express";

import { authenticate } from "../middlewares/authenticate.js";
import { requireAdmin } from "../middlewares/authorize.js";
import { addEvent } from "../controllers/event.controller.js";
import { errorHandler } from "../middlewares/errorHandler.js";

const router = Router();

router.post("/", authenticate, requireAdmin, addEvent);
router.use(errorHandler);


export default router;