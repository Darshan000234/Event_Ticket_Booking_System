import Button from "../ui/Button";

import { formatTicketPrice } from "../../utils/price";
import { formatDateTime } from "../../utils/date";
import { canCancelBooking } from "../../utils/bookingRules";

export default function BookingCard({
    booking,
    now,
    onCancel
}) {
    const { event } = booking;

    const isConfirmed =
        booking.status === "CONFIRMED";

    const canCancel = canCancelBooking(
        booking,
        now
    );

    function handleCancel() {
        if (canCancelBooking(booking, Date.now())) {
            onCancel(booking);
        }
    }

    return (
        <article
            aria-label={`Booking #${booking.id}`}
            className="
                rounded-xl border border-slate-200
                bg-white p-5 shadow-sm sm:p-6
            "
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Booking #{booking.id}
                    </p>

                    <h2 className="mt-2 break-words text-xl font-bold text-slate-900">
                        {event.name}
                    </h2>

                    <p className="mt-1 text-sm font-medium capitalize text-brand-700">
                        {event.category.toLowerCase()}
                    </p>
                </div>

                <span
                    className={`
                        rounded-full px-3 py-1.5
                        text-xs font-semibold
                        ${isConfirmed
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"}
                    `}
                >
                    {isConfirmed
                        ? "Confirmed"
                        : "Cancelled"}
                </span>
            </div>

            <dl className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                    <dt className="text-xs font-medium text-slate-500">
                        Venue
                    </dt>

                    <dd className="mt-1 break-words text-sm font-medium text-slate-900">
                        {event.venue}
                    </dd>
                </div>

                <div>
                    <dt className="text-xs font-medium text-slate-500">
                        Event date and time
                    </dt>

                    <dd className="mt-1 text-sm font-medium text-slate-900">
                        <time dateTime={event.dateTime}>
                            {formatDateTime(event.dateTime)}
                        </time>
                    </dd>
                </div>

                <div>
                    <dt className="text-xs font-medium text-slate-500">
                        Booked on
                    </dt>

                    <dd className="mt-1 text-sm font-medium text-slate-900">
                        <time dateTime={booking.bookedAt}>
                            {formatDateTime(booking.bookedAt)}
                        </time>
                    </dd>
                </div>

                <div>
                    <dt className="text-xs font-medium text-slate-500">
                        Tickets
                    </dt>

                    <dd className="mt-1 text-sm font-medium text-slate-900">
                        {booking.tickets}{" "}
                        {booking.tickets === 1
                            ? "ticket"
                            : "tickets"}
                    </dd>
                </div>
            </dl>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                        Original booking total
                    </p>

                    <p className="mt-1 break-all text-xl font-bold text-slate-900">
                        {formatTicketPrice(
                            booking.totalPrice
                        )}
                    </p>
                </div>

                {canCancel ? (
                    <Button
                        variant="secondary"
                        onClick={handleCancel}
                        aria-label={`Cancel booking #${booking.id}`}
                        className="
                            border-red-200 text-red-700
                            hover:bg-red-50
                        "
                    >
                        Cancel booking
                    </Button>
                ) : (
                    <p className="text-sm text-slate-500">
                        {isConfirmed
                            ? "Event already started"
                            : "Cancellation complete"}
                    </p>
                )}
            </div>
        </article>
    );
}