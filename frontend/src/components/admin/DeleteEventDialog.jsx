import Modal from "../ui/Modal";
import Button from "../ui/Button";
import ErrorMessage from "../ui/ErrorMessage";

import { formatDateTime } from "../../utils/date";

export default function DeleteEventDialog({
    event,
    busy,
    serverError,
    onClose,
    onConfirm
}) {
    function handleSubmit(submitEvent) {
        submitEvent.preventDefault();

        if (!busy) {
            onConfirm();
        }
    }

    return (
        <Modal
            title="Delete event?"
            description="Review the event before confirming deletion."
            onClose={onClose}
            busy={busy}
        >
            <form
                aria-label="Delete event"
                aria-busy={busy}
                onSubmit={handleSubmit}
                className="space-y-5"
            >
                <ErrorMessage message={serverError} />

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">
                        {event.eventCode}
                    </p>

                    <p className="mt-2 break-words text-lg font-bold text-slate-900">
                        {event.name}
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                        {event.venue}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                        {formatDateTime(event.dateTime)}
                    </p>
                </div>

                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                    <p className="text-sm font-semibold text-red-800">
                        This action cannot be undone.
                    </p>

                    <p className="mt-2 text-sm leading-6 text-red-700">
                        Events with associated booking
                        records cannot be deleted.
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <Button
                        variant="secondary"
                        onClick={onClose}
                        disabled={busy}
                        data-initial-focus
                    >
                        Keep event
                    </Button>

                    <Button
                        type="submit"
                        variant="danger"
                        disabled={busy}
                    >
                        {busy
                            ? "Deleting..."
                            : "Confirm deletion"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}