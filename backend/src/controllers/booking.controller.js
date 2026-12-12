import { bookEvent } from "../services/booking.service.js";

export async function createBooking(req, res, next) {

    try {

        const booking = await bookEvent(
            req.params.id,
            req.user.id,
            req.body?.tickets
        );

        return res.status(201).json({
            booking
        });

    } catch (error) {

        next(error);

    }

}