import prisma from "../config/database.js";
import { AppError } from "../errors/app.error.js";
import { parseEventId } from "./event.service.js";

function validateTicketQuantity(tickets) {

    if (
        !Number.isInteger(tickets) ||
        tickets < 1 ||
        tickets > 2147483647
    ) {
        throw new AppError(
            400,
            "Invalid ticket quantity"
        );
    }

}

async function handleUnavailableEvent(tx, eventId) {

    const event = await tx.event.findUnique({
        where: {
            id: eventId
        },
        select: {
            dateTime: true
        }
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

    return prisma.$transaction(async (tx) => {

        const [event] = await tx.event.updateManyAndReturn({
            where: {
                id: eventId,
                dateTime: {
                    gt: new Date()
                },
                seatsAvailable: {
                    gte: tickets
                }
            },
            data: {
                seatsAvailable: {
                    decrement: tickets
                }
            }
        });

        if (!event) {
            await handleUnavailableEvent(tx, eventId);
        }

        const bookedAt = new Date();

        if (event.dateTime <= bookedAt) {
            throw new AppError(
                400,
                "Event has already started"
            );
        }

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
                status: "CONFIRMED"
            }
        });

    }, {
        isolationLevel: "ReadCommitted"
    });

}