import Button from "../ui/Button";

import {
    formatTicketPrice
} from "../../utils/price";

const categoryStyles = {
    CONCERT: {
        background: "bg-purple-100 text-purple-700",
        icon: "M9 18V5l12-2v13M9 9l12-2M9 18a3 3 0 1 1-3-3h3M21 16a3 3 0 1 1-3-3h3"
    },

    CONFERENCE: {
        background: "bg-indigo-100 text-indigo-700",
        icon: "M3 4h18v12H3zM12 16v5M8 21h8M7 12l4-4 3 3 3-4"
    },

    SPORTS: {
        background: "bg-emerald-100 text-emerald-700",
        icon: "M8 3h8v8a4 4 0 0 1-8 0V3ZM8 5H4v3a4 4 0 0 0 4 4M16 5h4v3a4 4 0 0 1-4 4M12 15v5M8 21h8"
    },

    THEATRE: {
        background: "bg-rose-100 text-rose-700",
        icon: "M3 5h18v9c0 5-5 8-9 8s-9-3-9-8V5ZM7 10h2M15 10h2M8 15c2 3 6 3 8 0"
    },

    WORKSHOP: {
        background: "bg-amber-100 text-amber-700",
        icon: "M4 20h16M6 16l10-10 4 4-10 10H6v-4ZM13 9l4 4"
    },

    FESTIVAL: {
        background: "bg-orange-100 text-orange-700",
        icon: "M3 3l5 2-2 5-3-7ZM12 3l2 5M20 3l-5 7M3 21l7-14 7 7-14 7ZM16 18l5-2M20 9l2 2"
    },

    DEFAULT: {
        background: "bg-slate-100 text-slate-600",
        icon: "M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4V7ZM12 7v2m0 2v2m0 2v2"
    }
};

const dateFormatter = new Intl.DateTimeFormat(
    undefined,
    {
        dateStyle: "medium",
        timeStyle: "short"
    }
);

function getAvailability(event, now) {
    const startsAt = new Date(event.dateTime).getTime();

    if (!Number.isFinite(startsAt)) {
        return {
            canBook: false,
            label: "Date unavailable",
            style: "bg-slate-100 text-slate-700"
        };
    }

    if (startsAt <= now) {
        return {
            canBook: false,
            label: "Event started",
            style: "bg-slate-100 text-slate-700"
        };
    }

    if (event.seatsAvailable <= 0) {
        return {
            canBook: false,
            label: "Sold out",
            style: "bg-red-50 text-red-700"
        };
    }

    return {
        canBook: true,
        label: "Available",
        style: "bg-emerald-50 text-emerald-700"
    };
}

export default function EventCard({
    event,
    now,
    onBook
}) {
    const category =
        event.category.trim().toUpperCase();

    const categoryStyle =
        categoryStyles[category] ??
        categoryStyles.DEFAULT;

    const availability =
        getAvailability(event, now);

    const eventDate = new Date(event.dateTime);

    const validDate =
        Number.isFinite(eventDate.getTime());

    function handleBook() {
        if (!getAvailability(event, Date.now()).canBook) {
            return;
        }

        onBook(event);
    }

    return (
        <article
            aria-label={event.name}
            className="
                flex min-w-0 flex-col overflow-hidden
                rounded-xl border border-slate-200
                bg-white shadow-sm
            "
        >
            <div
                className={`
                    relative flex h-36
                    items-center justify-center
                    ${categoryStyle.background}
                `}
            >
                <span
                    className="
                        absolute left-4 top-4 rounded-md
                        bg-white/90 px-2.5 py-1
                        text-xs font-semibold capitalize
                    "
                >
                    {event.category.toLowerCase()}
                </span>

                <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-16 w-16"
                >
                    <path d={categoryStyle.icon} />
                </svg>
            </div>

            <div className="flex flex-1 flex-col p-5">
                <div className="mb-4">
                    <h3
                        className="
                            break-words text-lg font-semibold
                            leading-snug text-slate-900
                        "
                    >
                        {event.name}
                    </h3>

                    <div
                        className="
                            mt-3 flex items-start gap-2
                            text-sm text-slate-600
                        "
                    >
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="mt-0.5 h-4 w-4 shrink-0"
                        >
                            <path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" />
                            <circle cx="12" cy="10" r="2.5" />
                        </svg>

                        <span className="break-words">
                            {event.venue}
                        </span>
                    </div>

                    <div
                        className="
                            mt-2 flex items-start gap-2
                            text-sm text-slate-600
                        "
                    >
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="mt-0.5 h-4 w-4 shrink-0"
                        >
                            <rect
                                x="3"
                                y="5"
                                width="18"
                                height="16"
                                rx="2"
                            />

                            <path d="M16 3v4M8 3v4M3 10h18" />
                        </svg>

                        {validDate ? (
                            <time dateTime={event.dateTime}>
                                {dateFormatter.format(eventDate)}
                            </time>
                        ) : (
                            <span>Date unavailable</span>
                        )}
                    </div>
                </div>

                <div className="mb-5 flex flex-wrap items-center gap-2">
                    <span
                        className={`
                            rounded-full px-2.5 py-1
                            text-xs font-semibold
                            ${availability.style}
                        `}
                    >
                        {availability.label}
                    </span>

                    <span className="text-xs text-slate-600">
                        {event.seatsAvailable}{" "}
                        {event.seatsAvailable === 1
                            ? "seat available"
                            : "seats available"}
                    </span>
                </div>

                <div
                    className="
                        mt-auto flex items-center
                        justify-between gap-3
                        border-t border-slate-100 pt-4
                    "
                >
                    <div>
                        <p className="text-xs text-slate-500">
                            Per ticket
                        </p>

                        <p
                            className="
                                break-words text-xl font-bold
                                tracking-tight text-slate-900
                            "
                        >
                            {formatTicketPrice(event.ticketPrice)}
                        </p>
                    </div>

                    <Button
                        disabled={!availability.canBook}
                        onClick={handleBook}
                        aria-label={`Book ${event.name}`}
                        className="shrink-0"
                    >
                        Book
                    </Button>
                </div>
            </div>
        </article>
    );
}