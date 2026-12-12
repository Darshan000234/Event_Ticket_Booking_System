export function isUpcomingEvent(event, now) {
    const startsAt = new Date(event.dateTime).getTime();

    return (
        Number.isFinite(startsAt) &&
        startsAt > now
    );
}

export function getBookingBlockReason(event, now) {
    const startsAt = new Date(event.dateTime).getTime();

    if (!Number.isFinite(startsAt)) {
        return "Date unavailable";
    }

    if (startsAt <= now) {
        return "Event started";
    }

    if (event.seatsAvailable <= 0) {
        return "Sold out";
    }

    return "";
}

export function canBookEvent(event, now) {
    return getBookingBlockReason(event, now) === "";
}

export function canCancelBooking(booking, now) {
    return (
        booking.status === "CONFIRMED" &&
        isUpcomingEvent(booking.event, now)
    );
}

export function parseTicketQuantity(
    value,
    seatsAvailable
) {
    if (!/^\d+$/.test(value)) {
        return null;
    }

    const tickets = Number(value);

    if (
        !Number.isSafeInteger(tickets) ||
        tickets < 1 ||
        tickets > seatsAvailable ||
        tickets > 2147483647
    ) {
        return null;
    }

    return tickets;
}