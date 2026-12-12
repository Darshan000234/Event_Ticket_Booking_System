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

export async function createEvent(eventData) {
  if (!isNonEmptyString(eventData?.eventCode)) {
    throw new EventError(400, "Invalid event code");
  }

  if (!isNonEmptyString(eventData.name)) {
    throw new EventError(400, "Invalid event name");
  }
  return prisma.event.create({
    data: {
      eventCode: eventData.eventCode,
      name: eventData.name,
      venue: eventData.venue,
      category: eventData.category,
      dateTime: new Date(eventData.dateTime),
      ticketPrice: eventData.ticketPrice,
      seatsAvailable: eventData.seatsAvailable,
    },
  });
}
