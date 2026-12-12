import Button from "../ui/Button";

import { formatTicketPrice } from "../../utils/price";
import { formatDateTime } from "../../utils/date";

import {
    getBookingBlockReason
} from "../../utils/bookingRules";

export default function AdminEventTable({
    events,
    now,
    onEdit,
    onDelete,
    onAddSeats
}) {
    const headings = [
        "Event code",
        "Event name",
        "Category",
        "Venue",
        "Date and time",
        "Ticket price",
        "Available seats",
        "Status",
        "Actions"
    ];

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div
                role="region"
                aria-label="Scrollable event management table"
                tabIndex={0}
                className="overflow-x-auto"
            >
                <table className="w-full min-w-[1100px] text-left text-sm">
                    <caption className="sr-only">
                        Upcoming events and administrative actions
                    </caption>

                    <thead className="border-b border-slate-200 bg-slate-50">
                        <tr>
                            {headings.map((heading) => (
                                <th
                                    key={heading}
                                    scope="col"
                                    className="whitespace-nowrap px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-600"
                                >
                                    {heading}
                                </th>
                            ))}
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                        {events.map((event) => {
                            const blockReason =
                                getBookingBlockReason(
                                    event,
                                    now
                                );

                            const statusStyle = !blockReason
                                ? "bg-emerald-50 text-emerald-700"
                                : blockReason === "Sold out"
                                    ? "bg-red-50 text-red-700"
                                    : "bg-slate-100 text-slate-700";

                            return (
                                <tr
                                    key={event.id}
                                    className="transition-colors hover:bg-slate-50"
                                >
                                    <td className="px-4 py-4 font-medium text-slate-500">
                                        {event.eventCode}
                                    </td>

                                    <td className="min-w-40 break-words px-4 py-4 font-semibold text-slate-900">
                                        {event.name}
                                    </td>

                                    <td className="px-4 py-4 capitalize text-slate-600">
                                        {event.category.toLowerCase()}
                                    </td>

                                    <td className="min-w-28 px-4 py-4 text-slate-600">
                                        {event.venue}
                                    </td>

                                    <td className="min-w-40 px-4 py-4 text-slate-600">
                                        <time dateTime={event.dateTime}>
                                            {formatDateTime(
                                                event.dateTime
                                            )}
                                        </time>
                                    </td>

                                    <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-900">
                                        {formatTicketPrice(
                                            event.ticketPrice
                                        )}
                                    </td>

                                    <td className="px-4 py-4 font-semibold tabular-nums text-slate-900">
                                        {event.seatsAvailable.toLocaleString(
                                            "en-IN"
                                        )}
                                    </td>

                                    <td className="px-4 py-4">
                                        <span
                                            className={`
                                                inline-flex whitespace-nowrap
                                                rounded-full px-2.5 py-1
                                                text-xs font-semibold
                                                ${statusStyle}
                                            `}
                                        >
                                            {blockReason || "Available"}
                                        </span>
                                    </td>

                                    <td className="px-4 py-4">
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                variant="secondary"
                                                onClick={() => onEdit(event)}
                                                aria-label={`Edit ${event.name}`}
                                                className="min-h-8 px-3 py-1.5 text-xs text-brand-700"
                                            >
                                                Edit
                                            </Button>

                                            <Button
                                                variant="secondary"
                                                onClick={() => onAddSeats(event)}
                                                aria-label={`Add seats to ${event.name}`}
                                                className="min-h-8 whitespace-nowrap px-3 py-1.5 text-xs"
                                            >
                                                Add seats
                                            </Button>

                                            <Button
                                                variant="secondary"
                                                onClick={() => onDelete(event)}
                                                aria-label={`Delete ${event.name}`}
                                                className="min-h-8 border-red-200 px-3 py-1.5 text-xs text-red-700 hover:bg-red-50"
                                            >
                                                Delete
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}