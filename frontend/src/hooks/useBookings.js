import { useEffect, useState } from "react";

import { getMyBookings } from "../api/bookings.api";
import { getApiErrorMessage } from "../api/client";

export default function useBookings() {
    const [version, setVersion] = useState(0);

    const [result, setResult] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        async function loadBookings() {
            try {
                const bookings = await getMyBookings(
                    controller.signal
                );

                if (controller.signal.aborted) {
                    return;
                }

                setResult({
                    version,
                    bookings,
                    error: ""
                });
            } catch (error) {
                if (controller.signal.aborted) {
                    return;
                }

                setResult({
                    version,
                    bookings: [],
                    error: getApiErrorMessage(
                        error,
                        "Unable to load bookings. Please try again."
                    )
                });
            }
        }

        loadBookings();

        return () => {
            controller.abort();
        };
    }, [version]);

    function refresh() {
        setVersion((current) => current + 1);
    }

    const currentResult =
        result?.version === version
            ? result
            : null;

    return {
        bookings: currentResult?.bookings ?? [],
        error: currentResult?.error ?? "",
        isLoading: currentResult === null,
        refresh
    };
}