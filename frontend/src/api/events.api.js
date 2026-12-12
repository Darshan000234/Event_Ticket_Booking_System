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