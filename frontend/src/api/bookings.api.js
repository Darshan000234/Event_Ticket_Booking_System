import api from "./client";

export async function bookEvent(eventId, tickets) {
    const response = await api.post(
        `/events/${eventId}/book`,
        { tickets }
    );

    return response.data.booking;
}

export async function getMyBookings(signal) {
    const response = await api.get("/bookings/me", {
        signal
    });

    return response.data.bookings;
}

export async function cancelBooking(bookingId) {
    const response = await api.post(
        `/bookings/${bookingId}/cancel`
    );

    return response.data.booking;
}