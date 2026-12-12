import { createEvent, getUpcomingEvents, searchEvents, updateEvent, deleteEvent, addSeats } from "../services/event.service.js";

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

export async function search(req, res, next) {

    try {

        const events = await searchEvents(req.query);

        return res.status(200).json({
            events
        });

    } catch (error) {

        next(error);

    }

}

export async function editEvent(req, res, next) {

    try {

        const event = await updateEvent(
            req.params.id,
            req.body
        );

        return res.status(200).json({
            event
        });

    } catch (error) {

        next(error);

    }

}

export async function removeEvent(req, res, next) {

    try {

        await deleteEvent(req.params.id);

        return res.status(204).send();

    } catch (error) {

        next(error);

    }

}

export async function addEventSeats(req, res, next) {

    try {

        const event = await addSeats(
            req.params.id,
            req.body?.seats
        );

        return res.status(200).json({
            event
        });

    } catch (error) {

        next(error);

    }

}
