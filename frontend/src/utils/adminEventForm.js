import { parseTicketPrice } from "./price";

export const MAX_SEATS = 2147483647;

export function parseSeatQuantity(value, minimum = 0) {
    if (!/^\d+$/.test(value)) {
        return null;
    }

    const seats = Number(value);

    return Number.isSafeInteger(seats) &&
        seats >= minimum &&
        seats <= MAX_SEATS
        ? seats
        : null;
}

export function toLocalDateTimeInput(value) {
    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
        return "";
    }

    const year = date.getFullYear();

    if (year < 1 || year > 9999) {
        return "";
    }

    const pad = (number, length = 2) =>
        String(number).padStart(length, "0");

    return (
        `${pad(year, 4)}-` +
        `${pad(date.getMonth() + 1)}-` +
        `${pad(date.getDate())}` +
        `T${pad(date.getHours())}:` +
        `${pad(date.getMinutes())}:` +
        `${pad(date.getSeconds())}.` +
        `${pad(date.getMilliseconds(), 3)}`
    );
}

function toUtcDateTime(value, originalDateTime) {
    const match =
        /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/
            .exec(value);

    if (!match) {
        return null;
    }

    const normalized =
        `${match[1]}:${match[2] ?? "00"}.` +
        (match[3] ?? "").padEnd(3, "0");

    // Preserve the original instant when the
    // administrator has not changed the datetime.
    if (
        originalDateTime &&
        toLocalDateTimeInput(originalDateTime) === normalized
    ) {
        return new Date(originalDateTime).toISOString();
    }

    const date = new Date(normalized);

    if (toLocalDateTimeInput(date) !== normalized) {
        return null;
    }

    const iso = date.toISOString();

    return /^\d{4}-/.test(iso)
        ? iso
        : null;
}

function toPriceInput(price) {
    return (
        `${Math.floor(price / 100)}.` +
        String(price % 100).padStart(2, "0")
    );
}

export function initialEventForm(event) {
    return {
        eventCode: event?.eventCode ?? "",
        name: event?.name ?? "",
        venue: event?.venue ?? "",
        category: event?.category ?? "",

        dateTime: event
            ? toLocalDateTimeInput(event.dateTime)
            : "",

        ticketPrice: event
            ? toPriceInput(event.ticketPrice)
            : "",

        seatsAvailable: event
            ? String(event.seatsAvailable)
            : ""
    };
}

export function validateEventForm(values, originalEvent) {
    const data = {};
    const errors = {};

    const required = {
        eventCode: "Event code",
        name: "Event name",
        venue: "Venue",
        category: "Category"
    };

    for (const [key, label] of Object.entries(required)) {
        data[key] = values[key].trim();

        if (!data[key]) {
            errors[key] = `${label} is required`;
        }
    }

    data.dateTime = toUtcDateTime(
        values.dateTime,
        originalEvent?.dateTime
    );

    if (data.dateTime === null) {
        errors.dateTime =
            "Enter a valid event date and time";
    }

    data.ticketPrice = parseTicketPrice(
        values.ticketPrice
    );

    if (data.ticketPrice === null) {
        errors.ticketPrice =
            "Enter a valid price from ₹0 to ₹21,474,836.47 (up to 2 decimal places)";
    }

    // Validate and include seats only during creation.
    if (!originalEvent) {
        data.seatsAvailable = parseSeatQuantity(
            values.seatsAvailable
        );

        if (data.seatsAvailable === null) {
            errors.seatsAvailable =
                "Enter a whole number from 0 to 2,147,483,647";
        }
    }

    return { data, errors };
}