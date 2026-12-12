const dateFormatter = new Intl.DateTimeFormat(
    undefined,
    {
        dateStyle: "medium",
        timeStyle: "short"
    }
);

export function formatDateTime(value) {
    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {
        return "Date unavailable";
    }

    return dateFormatter.format(date);
}