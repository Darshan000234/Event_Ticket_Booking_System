import { useRef, useState } from "react";

import Modal from "../ui/Modal";
import Button from "../ui/Button";
import ErrorMessage from "../ui/ErrorMessage";

import { cancelBooking } from "../../api/bookings.api";
import { getApiErrorMessage } from "../../api/client";

import {
    canCancelBooking
} from "../../utils/bookingRules";

import { formatDateTime } from "../../utils/date";

export default function CancelBookingDialog({
    booking,
    now,
    onClose,
    onSuccess,
    onFailure
}) {
    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const submittingRef = useRef(false);

    const isEligible = canCancelBooking(
        booking,
        now
    );

    function handleClose() {
        if (!submittingRef.current) {
            onClose();
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submittingRef.current) {
            return;
        }

        if (!canCancelBooking(booking, Date.now())) {
            onFailure(
                booking.status !== "CONFIRMED"
                    ? "Booking already cancelled"
                    : "Event has already started"
            );

            return;
        }

        submittingRef.current = true;
        setIsSubmitting(true);

        try {
            const cancelledBooking =
                await cancelBooking(booking.id);

            onSuccess(cancelledBooking);
        } catch (error) {
            let message = getApiErrorMessage(
                error,
                "Unable to cancel your booking."
            );

            if (
                !error.response ||
                error.response.status >= 500
            ) {
                message +=
                    " Check the refreshed booking status before trying again.";
            }

            onFailure(message);
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    }

    return (
        <Modal
            title="Cancel booking?"
            description="Please review your reservation before confirming cancellation."
            onClose={handleClose}
            busy={isSubmitting}
        >
            <form
                aria-label="Cancel booking"
                aria-busy={isSubmitting}
                onSubmit={handleSubmit}
                className="space-y-5"
            >
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">
                        Booking #{booking.id}
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                        {booking.event.name}
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                        {formatDateTime(
                            booking.event.dateTime
                        )}
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                        {booking.tickets}{" "}
                        {booking.tickets === 1
                            ? "ticket"
                            : "tickets"}
                    </p>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm leading-6 text-amber-800">
                        Cancelling this booking will release
                        your reserved seats. Your cancelled
                        booking will remain in your booking
                        history.
                    </p>
                </div>

                {!isEligible && (
                    <ErrorMessage
                        message="This booking can no longer be cancelled."
                    />
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                    <Button
                        variant="secondary"
                        onClick={handleClose}
                        disabled={isSubmitting}
                        data-initial-focus
                    >
                        Keep booking
                    </Button>

                    <Button
                        type="submit"
                        variant="danger"
                        disabled={
                            isSubmitting ||
                            !isEligible
                        }
                    >
                        {isSubmitting
                            ? "Cancelling..."
                            : "Confirm cancellation"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}