import prisma from "../config/database.js";
import { AppError } from "../errors/app.error.js";
import { parseEventId } from "./event.service.js";

function validateTicketQuantity(tickets) {
  if (!Number.isInteger(tickets) || tickets < 1 || tickets > 2147483647) {
    throw new AppError(400, "Invalid ticket quantity");
  }
}

function parseBookingId(value) {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    throw new AppError(400, "Invalid booking ID");
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id) || id > 2147483647) {
    throw new AppError(400, "Invalid booking ID");
  }

  return id;
}

async function handleUnavailableEvent(tx, eventId) {
  const event = await tx.event.findUnique({
    where: {
      id: eventId,
    },
    select: {
      dateTime: true,
    },
  });

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.dateTime <= new Date()) {
    throw new AppError(400, "Event has already started");
  }

  throw new AppError(409, "Insufficient available seats");
}

export async function bookEvent(id, userId, tickets) {
  const eventId = parseEventId(id);

  validateTicketQuantity(tickets);
  // Check availability and decrement seats in one atomic update
  // to prevent concurrent bookings from overselling an event.
  return prisma.$transaction(
    async (tx) => {
      const [event] = await tx.event.updateManyAndReturn({
        where: {
          id: eventId,
          dateTime: {
            gt: new Date(),
          },
          seatsAvailable: {
            gte: tickets,
          },
        },
        data: {
          seatsAvailable: {
            decrement: tickets,
          },
        },
      });

      if (!event) {
        await handleUnavailableEvent(tx, eventId);
      }
      // Recheck the event start time because the database update
      // may have waited for another transaction to release its lock.
      const bookedAt = new Date();

      if (event.dateTime <= bookedAt) {
        throw new AppError(400, "Event has already started");
      }

      // Store the booking-time price in paise using BigInt
      // to avoid precision loss for large booking totals.

      const totalPrice = (
        BigInt(event.ticketPrice) * BigInt(tickets)
      ).toString();

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          bookedAt,
          status: "CONFIRMED",
        },
      });
    },
    {
      isolationLevel: "ReadCommitted",
    },
  );
}

export async function getMyBookings(userId) {
  return prisma.booking.findMany({
    where: {
      userId,
    },
    include: {
      event: true,
    },
    orderBy: [{ bookedAt: "desc" }, { id: "desc" }],
  });
}

export async function cancelBooking(id, userId) {
  const bookingId = parseBookingId(id);
  // Only transition confirmed bookings to cancelled so concurrent
  // cancellation requests cannot restore the same seats twice.
  return prisma.$transaction(
    async (tx) => {
      const [booking] = await tx.booking.updateManyAndReturn({
        where: {
          id: bookingId,
          userId,
          status: "CONFIRMED",
        },
        data: {
          status: "CANCELLED",
        },
      });

      if (!booking) {
        const existingBooking = await tx.booking.findUnique({
          where: { id: bookingId },
        });

        if (!existingBooking) {
          throw new AppError(404, "Booking not found");
        }

        if (existingBooking.userId !== userId) {
          throw new AppError(403, "You cannot cancel this booking");
        }

        throw new AppError(409, "Booking already cancelled");
      }

      const [event] = await tx.event.updateManyAndReturn({
        where: {
          id: booking.eventId,
          dateTime: {
            gt: new Date(),
          },
          seatsAvailable: {
            lte: 2147483647 - booking.tickets,
          },
        },
        data: {
          seatsAvailable: {
            increment: booking.tickets,
          },
        },
      });

      if (!event) {
        const existingEvent = await tx.event.findUnique({
          where: {
            id: booking.eventId,
          },
          select: {
            dateTime: true,
          },
        });

        if (!existingEvent) {
          throw new AppError(404, "Event not found");
        }

        if (existingEvent.dateTime <= new Date()) {
          throw new AppError(400, "Event has already started");
        }

        throw new AppError(409, "Maximum seat capacity exceeded");
      }

      if (event.dateTime <= new Date()) {
        throw new AppError(400, "Event has already started");
      }

      return booking;
    },
    {
      isolationLevel: "ReadCommitted",
    },
  );
}
