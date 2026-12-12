import { createEvent } from "../services/event.service.js";

export async function addEvent(req, res) {

    try {

        const event = await createEvent(req.body);

        return res.status(201).json({
            event
        });

    } catch (error) {

        return res.status(500).json({
            message: "Internal server error"
        });

    }

}