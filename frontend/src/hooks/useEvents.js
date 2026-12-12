import { useEffect, useState } from "react";

import {
    getUpcomingEvents,
    searchEvents
} from "../api/events.api";

import { getApiErrorMessage } from "../api/client";

export default function useEvents() {
    const [request, setRequest] = useState({
        params: {}
    });

    const [result, setResult] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        async function loadEvents() {
            try {
                const hasFilters =
                    Object.keys(request.params).length > 0;

                const events = hasFilters
                    ? await searchEvents(
                        request.params,
                        controller.signal
                    )
                    : await getUpcomingEvents(
                        controller.signal
                    );

                if (controller.signal.aborted) {
                    return;
                }

                setResult({
                    request,
                    events,
                    error: ""
                });
            } catch (error) {
                if (controller.signal.aborted) {
                    return;
                }

                setResult({
                    request,
                    events: [],
                    error: getApiErrorMessage(
                        error,
                        "Unable to load events. Please try again."
                    )
                });
            }
        }

        loadEvents();

        return () => {
            controller.abort();
        };
    }, [request]);

    function applyFilters(params) {
        setRequest({ params });
    }

    function retry() {
        setRequest((current) => ({
            params: current.params
        }));
    }

    const currentResult =
        result?.request === request
            ? result
            : null;

    return {
        events: currentResult?.events ?? [],
        error: currentResult?.error ?? "",
        isLoading: currentResult === null,

        isFiltered:
            Object.keys(request.params).length > 0,

        applyFilters,
        retry
    };
}