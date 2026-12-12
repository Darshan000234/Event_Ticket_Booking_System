import { useRef, useState } from "react";

import useEvents from "../hooks/useEvents";
import useCurrentTime from "../hooks/useCurrentTime";

import AdminEventTable from "../components/admin/AdminEventTable";
import EventForm from "../components/admin/EventForm";
import DeleteEventDialog from "../components/admin/DeleteEventDialog";
import AddSeatsDialog from "../components/admin/AddSeatsDialog";

import Button from "../components/ui/Button";
import LoadingSpinner from "../components/ui/LoadingSpinner";
import ErrorMessage from "../components/ui/ErrorMessage";
import EmptyState from "../components/ui/EmptyState";

import {
    getUpcomingEvents,
    createEvent,
    updateEvent,
    deleteEvent,
    addEventSeats
} from "../api/events.api";

import { getApiErrorMessage } from "../api/client";

import {
    isUpcomingEvent
} from "../utils/bookingRules";

export default function AdminEventsPage() {
    const {
        events,
        error,
        isLoading,
        retry
    } = useEvents();

    const now = useCurrentTime();

    const [dialog, setDialog] = useState(null);

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [mutationError, setMutationError] =
        useState("");

    const [successMessage, setSuccessMessage] =
        useState("");

    const submittingRef = useRef(false);

    const upcomingEvents = events.filter(
        (event) => isUpcomingEvent(event, now)
    );

    const availableEvents = upcomingEvents.filter(
        (event) => event.seatsAvailable > 0
    ).length;

    const soldOutEvents =
        upcomingEvents.length - availableEvents;

    const statistics = [
        {
            label: "Upcoming events",
            value: upcomingEvents.length
        },
        {
            label: "Available events",
            value: availableEvents
        },
        {
            label: "Sold-out events",
            value: soldOutEvents
        }
    ];

    function openDialog(type, event = null) {
        if (submittingRef.current) {
            return;
        }

        setMutationError("");
        setSuccessMessage("");

        setDialog({ type, event });
    }

    function closeDialog() {
        if (submittingRef.current) {
            return;
        }

        setDialog(null);
        setMutationError("");
    }

    async function runMutation(operation, confirmation) {
        if (submittingRef.current) {
            return;
        }

        submittingRef.current = true;

        setIsSubmitting(true);
        setMutationError("");
        setSuccessMessage("");

        try {
            await operation();

            setDialog(null);
            setSuccessMessage(confirmation);

            retry();
        } catch (error) {
            const fallback = error.isAxiosError
                ? "Unable to complete the operation."
                : error.message ||
                    "Unable to complete the operation.";

            let message = getApiErrorMessage(
                error,
                fallback
            );

            if (
                error.isAxiosError &&
                error.config?.method !== "get" &&
                (
                    !error.response ||
                    error.response.status >= 500
                )
            ) {
                message +=
                    " Close this dialog and refresh the event list before retrying.";
            }

            setMutationError(message);
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    }

    function handleSave(data) {
        if (dialog.type === "create") {
            return runMutation(
                () => createEvent(data),
                "Event created successfully."
            );
        }

        const originalEvent = dialog.event;

        return runMutation(
            async () => {
                const latestEvents =
                    await getUpcomingEvents();

                const latestEvent = latestEvents.find(
                    (event) => event.id === originalEvent.id
                );

                if (!latestEvent) {
                    throw new Error(
                        "This event is no longer in the upcoming catalogue. Close this dialog and refresh the event list."
                    );
                }

                const seatsWereEdited =
                    data.seatsAvailable !==
                    originalEvent.seatsAvailable;

                const availabilityChanged =
                    latestEvent.seatsAvailable !==
                    originalEvent.seatsAvailable;

                if (
                    seatsWereEdited &&
                    availabilityChanged
                ) {
                    throw new Error(
                        "Seat availability changed while editing. Close this dialog, refresh the event list and reopen the event before updating seats."
                    );
                }

                const payload = {
                    ...data,

                    seatsAvailable: seatsWereEdited
                        ? data.seatsAvailable
                        : latestEvent.seatsAvailable
                };

                return updateEvent(
                    originalEvent.id,
                    payload
                );
            },
            "Event updated successfully."
        );
    }

    function handleDelete() {
        const eventId = dialog.event.id;

        return runMutation(
            () => deleteEvent(eventId),
            "Event deleted successfully."
        );
    }

    function handleAddSeats(seats) {
        const eventId = dialog.event.id;

        return runMutation(
            () => addEventSeats(eventId, seats),
            "Seats added successfully."
        );
    }

    function handleRefresh() {
        setSuccessMessage("");
        retry();
    }

    return (
        <div className="space-y-7">
            <header className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-brand-700">
                        Admin dashboard
                    </p>

                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                        Manage events
                    </h1>

                    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
                        Create events, update event details,
                        manage available seats and maintain
                        the shared event catalogue.
                    </p>
                </div>

                <Button
                    onClick={() => openDialog("create")}
                    className="w-full sm:w-auto"
                >
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        className="h-4 w-4"
                    >
                        <path d="M12 5v14M5 12h14" />
                    </svg>

                    Create event
                </Button>
            </header>

            <div className="rounded-lg border border-indigo-100 bg-brand-50 px-4 py-3 text-sm leading-6 text-brand-800">
                This dashboard displays upcoming events only.
                Past events are excluded by the existing API.
            </div>

            {!isLoading && !error && (
                <section
                    aria-label="Upcoming event summary"
                    className="grid gap-4 sm:grid-cols-3"
                >
                    {statistics.map(({ label, value }) => (
                        <div
                            key={label}
                            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                        >
                            <p className="text-sm font-medium text-slate-500">
                                {label}
                            </p>

                            <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
                                {value.toLocaleString("en-IN")}
                            </p>
                        </div>
                    ))}
                </section>
            )}

            {successMessage && (
                <div
                    role="status"
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
                >
                    {successMessage}
                </div>
            )}

            <section aria-labelledby="admin-events-heading">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2
                            id="admin-events-heading"
                            className="text-xl font-bold text-slate-900"
                        >
                            Upcoming event catalogue
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Manage events and current availability.
                        </p>
                    </div>

                    <Button
                        variant="secondary"
                        onClick={handleRefresh}
                        disabled={isLoading}
                    >
                        Refresh
                    </Button>
                </div>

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
                        title="No upcoming events"
                        description="Create an event to make it available in the upcoming event catalogue."
                        action={
                            <Button
                                onClick={() => {
                                    openDialog("create");
                                }}
                            >
                                Create your first event
                            </Button>
                        }
                    />
                ) : (
                    <AdminEventTable
                        events={events}
                        now={now}
                        onEdit={(event) => {
                            openDialog("edit", event);
                        }}
                        onDelete={(event) => {
                            openDialog("delete", event);
                        }}
                        onAddSeats={(event) => {
                            openDialog("add-seats", event);
                        }}
                    />
                )}
            </section>

            {(dialog?.type === "create" ||
                dialog?.type === "edit") && (
                <EventForm
                    key={dialog.event?.id ?? "create"}
                    event={dialog.event}
                    busy={isSubmitting}
                    serverError={mutationError}
                    onClose={closeDialog}
                    onSubmit={handleSave}
                />
            )}

            {dialog?.type === "delete" && (
                <DeleteEventDialog
                    event={dialog.event}
                    busy={isSubmitting}
                    serverError={mutationError}
                    onClose={closeDialog}
                    onConfirm={handleDelete}
                />
            )}

            {dialog?.type === "add-seats" && (
                <AddSeatsDialog
                    event={dialog.event}
                    busy={isSubmitting}
                    serverError={mutationError}
                    onClose={closeDialog}
                    onSubmit={handleAddSeats}
                />
            )}
        </div>
    );
}