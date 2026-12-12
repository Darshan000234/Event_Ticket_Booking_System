import { useState } from "react";

import Modal from "../ui/Modal";
import Input from "../ui/Input";
import Button from "../ui/Button";
import ErrorMessage from "../ui/ErrorMessage";

import {
    initialEventForm,
    validateEventForm
} from "../../utils/adminEventForm";

export default function EventForm({
    event,
    busy,
    serverError,
    onClose,
    onSubmit
}) {
    const isEditing = Boolean(event);

    const title = isEditing
        ? "Edit event"
        : "Create event";

    const [values, setValues] = useState(
        () => initialEventForm(event)
    );

    const [errors, setErrors] = useState({});

    function handleChange(changeEvent) {
        const { name, value } = changeEvent.target;

        setValues((current) => ({
            ...current,
            [name]: value
        }));

        setErrors((current) => ({
            ...current,
            [name]: undefined
        }));
    }

    function handleSubmit(submitEvent) {
        submitEvent.preventDefault();

        if (busy) {
            return;
        }

        const result = validateEventForm(
            values,
            event
        );

        setErrors(result.errors);

        const invalidFields =
            Object.keys(result.errors);

        if (invalidFields.length > 0) {
            submitEvent.currentTarget.elements
                .namedItem(invalidFields[0])
                ?.focus();

            return;
        }

        onSubmit(result.data);
    }

    return (
        <Modal
            title={title}
            description={
                isEditing
                    ? "Update the event details and availability."
                    : "Add a new event to the shared catalogue."
            }
            onClose={onClose}
            busy={busy}
        >
            <form
                noValidate
                aria-label={title}
                aria-busy={busy}
                onSubmit={handleSubmit}
                className="space-y-5"
            >
                <ErrorMessage message={serverError} />

                <fieldset
                    disabled={busy}
                    className="space-y-4"
                >
                    <Input
                        label="Event code"
                        name="eventCode"
                        placeholder="EVT-001"
                        value={values.eventCode}
                        onChange={handleChange}
                        error={errors.eventCode}
                        data-initial-focus
                        required
                    />

                    <Input
                        label="Event name"
                        name="name"
                        placeholder="Enter event name"
                        value={values.name}
                        onChange={handleChange}
                        error={errors.name}
                        required
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Venue"
                            name="venue"
                            placeholder="Venue or city"
                            value={values.venue}
                            onChange={handleChange}
                            error={errors.venue}
                            required
                        />

                        <Input
                            label="Category"
                            name="category"
                            list="admin-event-categories"
                            placeholder="Select or enter"
                            value={values.category}
                            onChange={handleChange}
                            error={errors.category}
                            required
                        />

                        <datalist id="admin-event-categories">
                            <option value="CONCERT" />
                            <option value="CONFERENCE" />
                            <option value="SPORTS" />
                            <option value="THEATRE" />
                            <option value="WORKSHOP" />
                            <option value="FESTIVAL" />
                        </datalist>
                    </div>

                    <div>
                        <Input
                            label="Event date and time"
                            name="dateTime"
                            type="datetime-local"
                            step="0.001"
                            value={values.dateTime}
                            onChange={handleChange}
                            error={errors.dateTime}
                            aria-describedby="event-date-help"
                            required
                        />

                        <p
                            id="event-date-help"
                            className="mt-1.5 text-xs leading-5 text-slate-500"
                        >
                            Uses your local timezone. Past
                            events will not appear in the
                            upcoming events catalogue.
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Ticket price (₹)"
                            name="ticketPrice"
                            type="text"
                            inputMode="decimal"
                            placeholder="499.00"
                            value={values.ticketPrice}
                            onChange={handleChange}
                            error={errors.ticketPrice}
                            required
                        />

                        <Input
                            label="Available seats"
                            name="seatsAvailable"
                            type="text"
                            inputMode="numeric"
                            placeholder="100"
                            value={values.seatsAvailable}
                            onChange={handleChange}
                            error={errors.seatsAvailable}
                            required
                        />
                    </div>

                    <p className="text-xs leading-5 text-slate-500">
                        Enter 0 for a free event or an event
                        with no available seats.
                    </p>

                    {isEditing && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                            <p className="text-xs leading-5 text-amber-800">
                                Seat availability may change
                                while editing. Use Add seats
                                for ordinary seat increases.
                                Saving this form uses the
                                backend's full event update
                                operation.
                            </p>
                        </div>
                    )}
                </fieldset>

                <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-5">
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
                            ? isEditing
                                ? "Saving..."
                                : "Creating..."
                            : isEditing
                                ? "Save changes"
                                : "Create event"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}