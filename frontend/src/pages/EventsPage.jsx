import { useEffect, useState } from "react";

import useEvents from "../hooks/useEvents";

import EventFilters from "../components/events/EventFilters";
import EventCard from "../components/events/EventCard";

import Button from "../components/ui/Button";
import LoadingSpinner from "../components/ui/LoadingSpinner";
import ErrorMessage from "../components/ui/ErrorMessage";
import EmptyState from "../components/ui/EmptyState";

export default function EventsPage() {
    const {
        events,
        error,
        isLoading,
        isFiltered,
        applyFilters,
        retry
    } = useEvents();

    const [now, setNow] = useState(() => Date.now());

    const [bookingNotice, setBookingNotice] =
        useState("");

    useEffect(() => {
        const intervalId = window.setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => {
            window.clearInterval(intervalId);
        };
    }, []);

    function handleApplyFilters(params) {
        setBookingNotice("");

        applyFilters(params);
    }

    function handleRetry() {
        setBookingNotice("");

        retry();
    }

    function handleBook(event) {
        setBookingNotice(
            `Ticket booking for ${event.name} will be available in the next phase.`
        );
    }

    return (
        <div className="space-y-10">
            <section
                className="
                    rounded-2xl border border-indigo-100
                    bg-brand-50 p-5 sm:p-8 lg:p-10
                "
            >
                <div className="mb-7 max-w-2xl">
                    <p
                        className="
                            mb-3 text-xs font-semibold
                            uppercase tracking-widest
                            text-brand-700
                        "
                    >
                        Discover something new
                    </p>

                    <h1
                        className="
                            text-3xl font-bold tracking-tight
                            text-slate-900 sm:text-4xl
                            lg:text-5xl
                        "
                    >
                        Explore events
                    </h1>

                    <p
                        className="
                            mt-3 text-sm leading-7
                            text-slate-600 sm:text-base
                        "
                    >
                        Find your next memorable experience,
                        from live concerts and conferences
                        to sports, workshops and more.
                    </p>
                </div>

                <EventFilters
                    onApply={handleApplyFilters}
                />
            </section>

            <section aria-labelledby="events-heading">
                <div
                    className="
                        mb-6 flex flex-wrap items-end
                        justify-between gap-3
                    "
                >
                    <div>
                        <h2
                            id="events-heading"
                            className="
                                text-2xl font-bold
                                tracking-tight text-slate-900
                            "
                        >
                            {isFiltered
                                ? "Search results"
                                : "Upcoming events"}
                        </h2>

                        <p className="mt-1 text-sm text-slate-600">
                            {isFiltered
                                ? "Events matching your applied filters."
                                : "Discover experiences worth attending."}
                        </p>
                    </div>

                    {!isLoading && !error && (
                        <p
                            aria-live="polite"
                            className="text-sm text-slate-500"
                        >
                            {events.length}{" "}
                            {events.length === 1
                                ? "event"
                                : "events"}
                        </p>
                    )}
                </div>

                {bookingNotice && (
                    <div
                        role="status"
                        className="
                            mb-5 rounded-lg border
                            border-indigo-200 bg-indigo-50
                            px-4 py-3 text-sm
                            text-brand-800
                        "
                    >
                        {bookingNotice}
                    </div>
                )}

                {isLoading ? (
                    <div
                        className="
                            rounded-xl border border-slate-200
                            bg-white py-16
                        "
                    >
                        <LoadingSpinner message="Loading events..." />
                    </div>
                ) : error ? (
                    <div
                        className="
                            space-y-4 rounded-xl border
                            border-slate-200 bg-white p-6
                        "
                    >
                        <ErrorMessage message={error} />

                        <Button
                            variant="secondary"
                            onClick={handleRetry}
                        >
                            Retry
                        </Button>
                    </div>
                ) : events.length === 0 ? (
                    <EmptyState
                        title={
                            isFiltered
                                ? "No matching events"
                                : "No upcoming events"
                        }
                        description={
                            isFiltered
                                ? "Try changing or resetting your filters to find more events."
                                : "There are no upcoming events right now. Check back later."
                        }
                    />
                ) : (
                    <div
                        className="
                            grid grid-cols-1 gap-6
                            sm:grid-cols-2 lg:grid-cols-3
                        "
                    >
                        {events.map((event) => (
                            <EventCard
                                key={event.id}
                                event={event}
                                now={now}
                                onBook={handleBook}
                            />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}