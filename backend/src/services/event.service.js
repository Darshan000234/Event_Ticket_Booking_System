import prisma from "../config/database.js";
import { AppError } from "../errors/app.error.js";

export class EventError extends AppError {
  constructor(statusCode, message) {
    super(statusCode, message);

    this.name = "EventError";
  }
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0 && value <= 2147483647;
}

function isValidEventDate(value) {
  if (typeof value !== "string") {
    return false;
  }

  const isoFormat = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

  if (!isoFormat.test(value)) {
    return false;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const normalized = value.includes(".") ? value : value.replace("Z", ".000Z");

  return date.toISOString() === normalized;
}

function validateEventData(eventData) {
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

  if (!isNonNegativeInteger(eventData.ticketPrice)) {
    throw new EventError(400, "Invalid ticket price");
  }

  if (!isNonNegativeInteger(eventData.seatsAvailable)) {
    throw new EventError(400, "Invalid available seats");
  }
}

function getOptionalTextFilter(value, field) {
  if (value === undefined) {
    return undefined;
  }

  if (!isNonEmptyString(value)) {
    throw new EventError(400, `Invalid ${field} filter`);
  }

  return value.trim();
}

export async function getUpcomingEvents() {
  return prisma.event.findMany({
    where: {
      dateTime: {
        gt: new Date(),
      },
    },
  });
}

export async function createEvent(eventData) {
  validateEventData(eventData);

  try {
    return await prisma.event.create({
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
  } catch (error) {
    if (error?.code === "P2002") {
      throw new EventError(409, "Event code already exists");
    }

    throw error;
  }
}

export async function searchEvents(query = {}) {
  const name = getOptionalTextFilter(query.name, "name");

  const venue = getOptionalTextFilter(query.venue, "venue");

  const category = getOptionalTextFilter(query.category, "category");

  const where = {
    dateTime: {
      gt: new Date(),
    },
  };

  if (name !== undefined) {
    where.name = {
      contains: name,
      mode: "insensitive",
    };
  }

  if (venue !== undefined) {
    where.venue = {
      contains: venue,
      mode: "insensitive",
    };
  }

  if (category !== undefined) {
    where.category = {
      equals: category,
      mode: "insensitive",
    };
  }

  return prisma.event.findMany({
    where,
  });
}
