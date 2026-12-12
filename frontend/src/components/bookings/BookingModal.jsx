import { useRef, useState } from "react";

import Modal from "../ui/Modal";
import Input from "../ui/Input";
import Button from "../ui/Button";
import ErrorMessage from "../ui/ErrorMessage";

import { bookEvent } from "../../api/bookings.api";
import { getApiErrorMessage } from "../../api/client";

import { formatTicketPrice } from "../../utils/price";
import { formatDateTime } from "../../utils/date";

import {
    getBookingBlockReason,
    parseTicketQuantity
} from "../../utils/bookingRules";

export default function BookingModal({
    event,
    now,
    onClose,
    onSuccess,
    onFailure
}) {
    const [quantity, setQuantity] = useState("1");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const submittingRef = useRef(false);

    const tickets = parseTicketQuantity(
        quantity,
        event.seatsAvailable
    );

    const blockReason = getBookingBlockReason(
        event,
        now
    );

    const totalPrice = tickets === null
        ? null
        : BigInt(event.ticketPrice) * BigInt(tickets);

    function handleQuantityChange(value) {
        setQuantity(value);
        setError("");
    }

    function changeQuantity(amount) {
        const nextQuantity = (tickets ?? 1) + amount;

        if (
            nextQuantity >= 1 &&
            nextQuantity <= event.seatsAvailable
        ) {
            handleQuantityChange(String(nextQuantity));
        }
    }

    function handleClose() {
        if (!submittingRef.current) {
            onClose();
        }
    }

    async function handleSubmit(submitEvent) {
        submitEvent.preventDefault();

        if (submittingRef.current) {
            return;
        }

        const reason = getBookingBlockReason(
            event,
            Date.now()
        );

        if (reason) {
            onFailure(reason);
            return;
        }

        const validatedTickets = parseTicketQuantity(
            quantity,
            event.seatsAvailable
        );

        if (validatedTickets === null) {
            setError(
                `Enter a whole number from 1 to ${event.seatsAvailable}`
            );

            return;
        }

        submittingRef.current = true;
        setIsSubmitting(true);
        setError("");

        try {
            const booking = await bookEvent(
                event.id,
                validatedTickets
            );

            onSuccess(booking);
        } catch (error) {
            let message = getApiErrorMessage(
                error,
                "Unable to complete your booking."
            );

            if (
                !error.response ||
                error.response.status >= 500
            ) {
                message +=
                    " Check My bookings before submitting again.";
            }

            onFailure(message);
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    }

    return (
        <Modal
            title="Book tickets"
            description="Choose your tickets and confirm your reservation."
            onClose={handleClose}
            busy={isSubmitting}
        >
            <form
                noValidate
                aria-label="Book tickets"
                aria-busy={isSubmitting}
                onSubmit={handleSubmit}
                className="space-y-5"
            >
                <div className="rounded-xl bg-brand-50 p-4">
                    <p
                        className="
                            text-xs font-semibold uppercase
                            tracking-wide text-brand-700
                        "
                    >
                        {event.category}
                    </p>

                    <p className="mt-2 text-lg font-bold break-words">
                        {event.name}
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                        {event.venue}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                        <time dateTime={event.dateTime}>
                            {formatDateTime(event.dateTime)}
                        </time>
                    </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-sm text-slate-500">
                            Price per ticket
                        </p>

                        <p className="mt-1 text-xl font-bold">
                            {formatTicketPrice(event.ticketPrice)}
                        </p>
                    </div>

                    <span
                        className="
                            rounded-lg bg-emerald-50 px-3 py-2
                            text-sm font-medium text-emerald-700
                        "
                    >
                        {event.seatsAvailable} seats available
                    </span>
                </div>

                <ErrorMessage message={blockReason} />

                <fieldset
                    disabled={isSubmitting || Boolean(blockReason)}
                    className="space-y-3"
                >
                    <Input
                        label="Ticket quantity"
                        name="tickets"
                        type="text"
                        inputMode="numeric"
                        value={quantity}
                        onChange={(event) => {
                            handleQuantityChange(
                                event.target.value
                            );
                        }}
                        error={error}
                        data-initial-focus
                        aria-describedby="ticket-quantity-help"
                    />

                    <div className="flex items-center justify-between gap-3">
                        <p
                            id="ticket-quantity-help"
                            className="text-xs text-slate-500"
                        >
                            Select between 1 and{" "}
                            {event.seatsAvailable} tickets.
                        </p>

                        <div className="flex shrink-0 gap-2">
                            <Button
                                variant="secondary"
                                aria-label="Decrease quantity"
                                disabled={
                                    tickets === null ||
                                    tickets <= 1
                                }
                                onClick={() => changeQuantity(-1)}
                            >
                                −
                            </Button>

                            <Button
                                variant="secondary"
                                aria-label="Increase quantity"
                                disabled={
                                    tickets === null ||
                                    tickets >= event.seatsAvailable
                                }
                                onClick={() => changeQuantity(1)}
                            >
                                +
                            </Button>
                        </div>
                    </div>
                </fieldset>

                <div
                    className="
                        flex flex-wrap items-center
                        justify-between gap-3 rounded-xl
                        border border-slate-200 bg-slate-50 p-4
                    "
                >
                    <span className="text-sm font-medium text-slate-600">
                        Estimated total
                    </span>

                    <span
                        aria-live="polite"
                        className="break-all text-2xl font-bold"
                    >
                        {totalPrice === null
                            ? "—"
                            : formatTicketPrice(totalPrice)}
                    </span>
                </div>

                <p className="text-xs leading-5 text-slate-500">
                    Final availability and price are confirmed
                    by the server when booking.
                </p>

                <div className="grid grid-cols-2 gap-3">
                    <Button
                        variant="secondary"
                        onClick={handleClose}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        disabled={
                            isSubmitting ||
                            Boolean(blockReason)
                        }
                    >
                        {isSubmitting
                            ? "Booking..."
                            : "Confirm booking"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}