import { Router } from "express";

import {
    register,
    login
} from "../controllers/auth.controller.js";

import { errorHandler } from "../middlewares/errorHandler.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);

router.use(errorHandler);

export default router;