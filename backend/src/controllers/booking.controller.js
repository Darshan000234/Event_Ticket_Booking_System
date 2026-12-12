import {
  bookEvent,
  getMyBookings,
  cancelBooking,
} from "../services/booking.service.js";

export async function createBooking(req, res, next) {
  try {
    const booking = await bookEvent(
      req.params.id,
      req.user.id,
      req.body?.tickets,
    );

    return res.status(201).json({
      booking,
    });
  } catch (error) {
    next(error);
  }
}

export async function getBookings(req, res, next) {
  try {
    const bookings = await getMyBookings(req.user.id);

    return res.status(200).json({
      bookings,
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelUserBooking(req, res, next) {
  try {
    const booking = await cancelBooking(req.params.id, req.user.id);

    return res.status(200).json({
      booking,
    });
  } catch (error) {
    next(error);
  }
}
