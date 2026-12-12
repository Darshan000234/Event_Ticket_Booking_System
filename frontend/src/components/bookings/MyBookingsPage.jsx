import { useState } from "react";
import { Link } from "react-router-dom";

import useBookings from "../hooks/useBookings";
import useCurrentTime from "../hooks/useCurrentTime";

import BookingCard from "../components/bookings/BookingCard";
import CancelBookingDialog from "../components/bookings/CancelBookingDialog";

import Button from "../components/ui/Button";
import LoadingSpinner from "../components/ui/LoadingSpinner";
import ErrorMessage from "../components/ui/ErrorMessage";
import EmptyState from "../components/ui/EmptyState";

import {
    canCancelBooking
} from "../utils/bookingRules";

export default function MyBookingsPage() {
    const {
        bookings,
        error,
        isLoading,
        refresh
    } = useBookings();

    const now = useCurrentTime();

    const [selectedBooking, setSelectedBooking] =
        useState(null);

    const [successMessage, setSuccessMessage] =
        useState("");

    const [cancellationError, setCancellationError] =
        useState("");

    function handleCancel(booking) {
        setSuccessMessage("");
        setCancellationError("");

        if (!canCancelBooking(booking, Date.now())) {
            setCancellationError(
                "This booking can no longer be cancelled."
            );

            refresh();
            return;
        }

        setSelectedBooking(booking);
    }

    function handleCancellationSuccess(booking) {
        setSelectedBooking(null);
        setCancellationError("");

        setSuccessMessage(
            `Booking #${booking.id} cancelled successfully.`
        );

        refresh();
    }

    function handleCancellationFailure(message) {
        setSelectedBooking(null);
        setSuccessMessage("");
        setCancellationError(message);

        refresh();
    }

    return (
        <div className="mx-auto max-w-4xl space-y-7">
            <header
                className="
                    flex flex-wrap items-start
                    justify-between gap-4
                "
            >
                <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-brand-700">
                        Your reservations
                    </p>

                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                        My bookings
                    </h1>

                    <p className="mt-3 text-sm leading-6 text-slate-600">
                        View your event reservations, booking
                        history and cancellation options.
                    </p>
                </div>

                <Link
                    to="/events"
                    className="
                        inline-flex min-h-10 items-center
                        rounded-lg border border-slate-300
                        bg-white px-4 py-2.5
                        text-sm font-semibold text-slate-700
                        hover:bg-slate-50
                    "
                >
                    Browse events
                </Link>
            </header>

            {successMessage && (
                <div
                    role="status"
                    className="
                        rounded-xl border border-emerald-200
                        bg-emerald-50 p-4 text-sm
                        font-medium text-emerald-800
                    "
                >
                    {successMessage}
                </div>
            )}

            <ErrorMessage message={cancellationError} />

            {isLoading ? (
                <div className="rounded-xl border border-slate-200 bg-white py-16">
                    <LoadingSpinner
                        message="Loading bookings..."
                    />
                </div>
            ) : error ? (
                <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                    <ErrorMessage message={error} />

                    <Button
                        variant="secondary"
                        onClick={refresh}
                    >
                        Retry
                    </Button>
                </div>
            ) : bookings.length === 0 ? (
                <EmptyState
                    title="No bookings yet"
                    description="Discover upcoming events and reserve your first tickets."
                    action={
                        <Link
                            to="/events"
                            className="
                                inline-flex rounded-lg
                                bg-brand-600 px-5 py-3
                                text-sm font-semibold text-white
                                hover:bg-brand-700
                            "
                        >
                            Explore events
                        </Link>
                    }
                />
            ) : (
                <section aria-label="Booking history">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-slate-900">
                            Booking history
                        </h2>

                        <p
                            aria-live="polite"
                            className="text-sm text-slate-500"
                        >
                            {bookings.length}{" "}
                            {bookings.length === 1
                                ? "booking"
                                : "bookings"}
                        </p>
                    </div>

                    <div className="space-y-4">
                        {bookings.map((booking) => (
                            <BookingCard
                                key={booking.id}
                                booking={booking}
                                now={now}
                                onCancel={handleCancel}
                            />
                        ))}
                    </div>
                </section>
            )}

            {selectedBooking && (
                <CancelBookingDialog
                    key={selectedBooking.id}
                    booking={selectedBooking}
                    now={now}
                    onClose={() => setSelectedBooking(null)}
                    onSuccess={handleCancellationSuccess}
                    onFailure={handleCancellationFailure}
                />
            )}
        </div>
    );
}