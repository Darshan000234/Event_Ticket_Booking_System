import { createEvent,getUpcomingEvents } from "../services/event.service.js";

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

export async function getEvents(req, res, next) {

    try {

        const events = await getUpcomingEvents();

        return res.status(200).json({
            events
        });

    } catch (error) {

        next(error);

    }

}