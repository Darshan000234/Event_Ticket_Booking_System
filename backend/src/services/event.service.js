import prisma from "../config/database.js";

export class EventError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = "EventError";
    this.statusCode = statusCode;
  }
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidEventDate(value) {

    if (typeof value !== "string") {
        return false;
    }

    const isoFormat =
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

    if (!isoFormat.test(value)) {
        return false;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return false;
    }

    const normalized = value.includes(".")
        ? value
        : value.replace("Z", ".000Z");

    return date.toISOString() === normalized;

}

export async function createEvent(eventData) {

    if (!isNonEmptyString(eventData?.eventCode)) {
        throw new EventError(400, "Invalid event code");
    }

    if (!isNonEmptyString(eventData.name)) {
        throw new EventError(400, "Invalid event name");
    }

    if (!isNonEmptyString(eventData.venue)) {
        throw new EventError(400, "Invalid venue");
    }

    if (!isNonEmptyString(eventData.category)) {
        throw new EventError(400, "Invalid event category");
    }

    if (!isValidEventDate(eventData.dateTime)) {
        throw new EventError(400, "Invalid event date");
    }

    if (
        !Number.isInteger(eventData.ticketPrice) ||
        eventData.ticketPrice < 0 ||
        eventData.ticketPrice > 2147483647
    ) {
        throw new EventError(400, "Invalid ticket price");
    }

    if (
        !Number.isInteger(eventData.seatsAvailable) ||
        eventData.seatsAvailable < 0 ||
        eventData.seatsAvailable > 2147483647
    ) {
        throw new EventError(400, "Invalid available seats");
    }

    try {

        return await prisma.event.create({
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

    } catch (error) {

        if (error?.code === "P2002") {

            throw new EventError(
                409,
                "Event code already exists"
            );

        }

        throw error;

    }

}