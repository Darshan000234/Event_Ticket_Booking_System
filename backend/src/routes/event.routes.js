import { Router } from "express";
import { authenticate } from "../middlewares/authenticate.js";

const router = Router();

router.post("/", authenticate, (req, res) => {

    return res.status(501).json({
        message: "Event creation not implemented"
    });

});

export default router;