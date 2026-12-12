import { useState } from "react";

import Modal from "../ui/Modal";
import Input from "../ui/Input";
import Button from "../ui/Button";
import ErrorMessage from "../ui/ErrorMessage";

import {
    MAX_SEATS,
    parseSeatQuantity
} from "../../utils/adminEventForm";

export default function AddSeatsDialog({
    event,
    busy,
    serverError,
    onClose,
    onSubmit
}) {
    const [quantity, setQuantity] = useState("");

    const [error, setError] = useState("");

    const seats = parseSeatQuantity(quantity, 1);

    const estimatedAvailability =
        seats === null
            ? null
            : event.seatsAvailable + seats;

    const exceedsCapacity =
        estimatedAvailability !== null &&
        estimatedAvailability > MAX_SEATS;

    function handleChange(changeEvent) {
        setQuantity(changeEvent.target.value);
        setError("");
    }

    function handleSubmit(submitEvent) {
        submitEvent.preventDefault();

        if (busy) {
            return;
        }

        if (seats === null) {
            setError(
                "Enter a whole number from 1 to 2,147,483,647"
            );

            return;
        }

        if (exceedsCapacity) {
            setError("Maximum seat capacity exceeded");
            return;
        }

        setError("");

        onSubmit(seats);
    }

    return (
        <Modal
            title="Add seats"
            description="Increase the available ticket quantity for this event."
            onClose={onClose}
            busy={busy}
        >
            <form
                noValidate
                aria-label="Add seats"
                aria-busy={busy}
                onSubmit={handleSubmit}
                className="space-y-5"
            >
                <ErrorMessage message={serverError} />

                <div className="rounded-xl bg-brand-50 p-4">
                    <p className="text-xs font-semibold text-brand-700">
                        {event.eventCode}
                    </p>

                    <p className="mt-2 break-words text-lg font-bold text-slate-900">
                        {event.name}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-3">
                        <span className="text-sm text-slate-600">
                            Current available seats
                        </span>

                        <span className="text-2xl font-bold text-brand-700">
                            {event.seatsAvailable}
                        </span>
                    </div>
                </div>

                <Input
                    label="Additional seats"
                    name="seats"
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter seat quantity"
                    value={quantity}
                    onChange={handleChange}
                    error={error}
                    disabled={busy}
                    data-initial-focus
                    required
                />

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <span className="text-sm font-medium text-slate-600">
                        Estimated availability
                    </span>

                    <span
                        aria-live="polite"
                        className="text-2xl font-bold text-slate-900"
                    >
                        {estimatedAvailability === null ||
                        exceedsCapacity
                            ? "—"
                            : estimatedAvailability}
                    </span>
                </div>

                <p className="text-xs leading-5 text-slate-500">
                    The server will atomically add seats
                    to the current availability. The final
                    seat count may differ from this estimate
                    if bookings change concurrently.
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                    <Button
                        variant="secondary"
                        onClick={onClose}
                        disabled={busy}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        disabled={busy}
                    >
                        {busy
                            ? "Adding seats..."
                            : "Confirm add seats"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}