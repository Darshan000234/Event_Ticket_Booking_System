import { createEvent } from "../services/event.service.js";

export async function addEvent(req, res, next) {

    try {

        const event = await createEvent(req.body);

        return res.status(201).json({
            event
        });

    } catch (error) {

        next(error);

    }

}