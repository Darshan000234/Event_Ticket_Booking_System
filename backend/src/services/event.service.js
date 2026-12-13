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

function validateEventData(eventData, operation) {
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

  if (new Date(eventData.dateTime).getTime() <= Date.now()) {
    throw new EventError(400, "Event date and time must be in the future");
  }

  if (!isNonNegativeInteger(eventData.ticketPrice)) {
    throw new EventError(400, "Invalid ticket price");
  }

  if (operation === "create") {
    if (!isNonNegativeInteger(eventData.seatsAvailable)) {
      throw new EventError(400, "Invalid available seats");
    }
  }
  // Prevent stale event edits from overwriting availability
  // changed by bookings, cancellations or seat additions.
  if (operation === "update" && Object.hasOwn(eventData, "seatsAvailable")) {
    throw new EventError(400, "Available seats cannot be updated directly");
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

function parseOptionalDate(value, message) {
  if (value === undefined) {
    return undefined;
  }

  if (!isValidEventDate(value)) {
    throw new EventError(400, message);
  }

  return new Date(value);
}

function parseOptionalPrice(value, message) {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new EventError(400, message);
  }

  const price = Number(value);

  if (!isNonNegativeInteger(price)) {
    throw new EventError(400, message);
  }

  return price;
}

function parseSearchFilters(query) {
  const filters = {
    name: getOptionalTextFilter(query.name, "name"),

    venue: getOptionalTextFilter(query.venue, "venue"),

    category: getOptionalTextFilter(query.category, "category"),

    startDate: parseOptionalDate(query.startDate, "Invalid start date"),

    endDate: parseOptionalDate(query.endDate, "Invalid end date"),

    minPrice: parseOptionalPrice(query.minPrice, "Invalid minimum price"),

    maxPrice: parseOptionalPrice(query.maxPrice, "Invalid maximum price"),
  };

  const { startDate, endDate, minPrice, maxPrice } = filters;

  if (startDate !== undefined && endDate !== undefined && startDate > endDate) {
    throw new EventError(400, "Invalid date range");
  }

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new EventError(400, "Invalid price range");
  }

  return filters;
}

function buildRange(minimum, maximum) {
  const range = {};

  if (minimum !== undefined) {
    range.gte = minimum;
  }

  if (maximum !== undefined) {
    range.lte = maximum;
  }

  return range;
}

function buildEventSearchWhere(filters) {
  const { name, venue, category, startDate, endDate, minPrice, maxPrice } =
    filters;

  const where = {
    dateTime: {
      gt: new Date(),
      ...buildRange(startDate, endDate),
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

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.ticketPrice = buildRange(minPrice, maxPrice);
  }

  return where;
}

function buildEventWriteData(eventData, operation) {
  return {
    eventCode: eventData.eventCode.trim(),
    name: eventData.name.trim(),
    venue: eventData.venue.trim(),
    category: eventData.category.trim(),
    dateTime: new Date(eventData.dateTime),
    ticketPrice: eventData.ticketPrice,
    ...(operation === "create" && {
      seatsAvailable: eventData.seatsAvailable,
    }),
  };
}

function mapEventCodeError(error) {
  if (error?.code === "P2002") {
    return new EventError(409, "Event code already exists");
  }

  return error;
}

export async function getUpcomingEvents() {
  return searchEvents();
}

export async function createEvent(eventData) {
  validateEventData(eventData, "create");

  try {
    return await prisma.event.create({
      data: buildEventWriteData(eventData, "create"),
    });
  } catch (error) {
    throw mapEventCodeError(error);
  }
}

export async function searchEvents(query = {}) {
  const filters = parseSearchFilters(query);

  const where = buildEventSearchWhere(filters);

  return prisma.event.findMany({
    where,
    orderBy: [{ dateTime: "asc" }, { id: "asc" }],
  });
}

export async function updateEvent(id, eventData) {
  const eventId = parseEventId(id);

  validateEventData(eventData, "update");

  try {
    return await prisma.event.update({
      where: {
        id: eventId,
      },
      data: buildEventWriteData(eventData, "update"),
    });
  } catch (error) {
    if (error?.code === "P2025") {
      throw new EventError(404, "Event not found");
    }

    throw mapEventCodeError(error);
  }
}

export async function deleteEvent(id) {
  const eventId = parseEventId(id);

  try {
    await prisma.event.delete({
      where: {
        id: eventId,
      },
    });
  } catch (error) {
    if (error?.code === "P2025") {
      throw new EventError(404, "Event not found");
    }

    if (error?.code === "P2003") {
      throw new EventError(
        409,
        "Cannot delete an event with existing bookings",
      );
    }

    throw error;
  }
}

export function parseEventId(value) {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    throw new EventError(400, "Invalid event ID");
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id) || id > 2147483647) {
    throw new EventError(400, "Invalid event ID");
  }

  return id;
}

export async function addSeats(id, seats) {
  const eventId = parseEventId(id);

  if (!Number.isInteger(seats) || seats < 1 || seats > 2147483647) {
    throw new EventError(400, "Invalid seat quantity");
  }

  const [event] = await prisma.event.updateManyAndReturn({
    where: {
      id: eventId,
      seatsAvailable: {
        lte: 2147483647 - seats,
      },
    },
    data: {
      seatsAvailable: {
        increment: seats,
      },
    },
  });

  if (!event) {
    const existingEvent = await prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });

    if (!existingEvent) {
      throw new EventError(404, "Event not found");
    }

    throw new EventError(409, "Maximum seat capacity exceeded");
  }

  return event;
}
