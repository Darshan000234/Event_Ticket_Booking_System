import api from "./client";

export async function getUpcomingEvents(signal) {
    const response = await api.get("/events", {
        signal
    });

    return response.data.events;
}

export async function searchEvents(params, signal) {
    const response = await api.get("/events/search", {
        params,
        signal
    });

    return response.data.events;
}

export async function createEvent(eventData) {
    const response = await api.post(
        "/events",
        eventData
    );

    return response.data.event;
}

export async function updateEvent(eventId, eventData) {
    const response = await api.put(
        `/events/${eventId}`,
        eventData
    );

    return response.data.event;
}

export async function deleteEvent(eventId) {
    await api.delete(`/events/${eventId}`);
}

export async function addEventSeats(eventId, seats) {
    const response = await api.post(
        `/events/${eventId}/add-seats`,
        { seats }
    );

    return response.data.event;
}