import prisma from "../config/database.js";

export class EventError extends Error {

    constructor(statusCode, message) {
        super(message);
        this.name = "EventError";
        this.statusCode = statusCode;
    }

}

export async function createEvent(eventData) {
    if (
    typeof eventData?.eventCode !== "string" ||
    !eventData.eventCode.trim()
) {
    throw new EventError(
        400,
        "Invalid event code"
    );
}
    return prisma.event.create({
        data: {
            eventCode: eventData.eventCode,
            name: eventData.name,
            venue: eventData.venue,
            category: eventData.category,
            dateTime: new Date(eventData.dateTime),
            ticketPrice: eventData.ticketPrice,
            seatsAvailable: eventData.seatsAvailable
        }
    });

}