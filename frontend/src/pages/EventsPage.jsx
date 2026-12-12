import { useState } from "react";
import { Link } from "react-router-dom";

import useEvents from "../hooks/useEvents";
import useCurrentTime from "../hooks/useCurrentTime";

import EventFilters from "../components/events/EventFilters";
import EventCard from "../components/events/EventCard";
import BookingModal from "../components/bookings/BookingModal";

import Button from "../components/ui/Button";
import LoadingSpinner from "../components/ui/LoadingSpinner";
import ErrorMessage from "../components/ui/ErrorMessage";
import EmptyState from "../components/ui/EmptyState";

import {
    getBookingBlockReason
} from "../utils/bookingRules";

import { formatTicketPrice } from "../utils/price";

export default function EventsPage() {
    const {
        events,
        error,
        isLoading,
        isFiltered,
        applyFilters,
        retry
    } = useEvents();

    const now = useCurrentTime();

    const [selectedEvent, setSelectedEvent] =
        useState(null);

    const [bookingConfirmation, setBookingConfirmation] =
        useState(null);

    const [bookingError, setBookingError] =
        useState("");

    function clearBookingFeedback() {
        setBookingConfirmation(null);
        setBookingError("");
    }

    function handleApplyFilters(params) {
        clearBookingFeedback();
        applyFilters(params);
    }

    function handleBook(event) {
        clearBookingFeedback();

        const reason = getBookingBlockReason(
            event,
            Date.now()
        );

        if (reason) {
            setBookingError(reason);
            retry();
            return;
        }

        setSelectedEvent(event);
    }

    function handleBookingSuccess(booking) {
        setSelectedEvent(null);
        setBookingError("");
        setBookingConfirmation(booking);

        retry();
    }

    function handleBookingFailure(message) {
        setSelectedEvent(null);
        setBookingConfirmation(null);
        setBookingError(message);

        retry();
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

                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                        Explore events
                    </h1>

                    <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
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
                <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h2
                            id="events-heading"
                            className="text-2xl font-bold tracking-tight text-slate-900"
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

                {bookingConfirmation && (
                    <div
                        role="status"
                        className="
                            mb-5 flex flex-wrap
                            items-center justify-between gap-4
                            rounded-xl border border-emerald-200
                            bg-emerald-50 p-4
                            text-emerald-800
                        "
                    >
                        <div>
                            <p className="font-semibold">
                                Booking #{bookingConfirmation.id}{" "}
                                confirmed successfully.
                            </p>

                            <p className="mt-1 text-sm">
                                {bookingConfirmation.tickets}{" "}
                                {bookingConfirmation.tickets === 1
                                    ? "ticket"
                                    : "tickets"}
                                {" · "}
                                {formatTicketPrice(
                                    bookingConfirmation.totalPrice
                                )}
                            </p>
                        </div>

                        <Link
                            to="/my-bookings"
                            className="
                                rounded-lg bg-brand-600
                                px-4 py-2.5 text-sm
                                font-semibold text-white
                                hover:bg-brand-700
                            "
                        >
                            View my bookings
                        </Link>
                    </div>
                )}

                {bookingError && (
                    <div className="mb-5 space-y-2">
                        <ErrorMessage message={bookingError} />

                        <Link
                            to="/my-bookings"
                            className="text-sm font-medium text-brand-700 hover:underline"
                        >
                            View my bookings
                        </Link>
                    </div>
                )}

                {isLoading ? (
                    <div className="rounded-xl border border-slate-200 bg-white py-16">
                        <LoadingSpinner
                            message="Loading events..."
                        />
                    </div>
                ) : error ? (
                    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                        <ErrorMessage message={error} />

                        <Button
                            variant="secondary"
                            onClick={retry}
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
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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

            {selectedEvent && (
                <BookingModal
                    key={selectedEvent.id}
                    event={selectedEvent}
                    now={now}
                    onClose={() => setSelectedEvent(null)}
                    onSuccess={handleBookingSuccess}
                    onFailure={handleBookingFailure}
                />
            )}
        </div>
    );
}