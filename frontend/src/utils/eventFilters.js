import { parseTicketPrice } from "./price.js";

export const EMPTY_FILTERS = {
    name: "",
    venue: "",
    category: "",
    startDate: "",
    endDate: "",
    minPrice: "",
    maxPrice: ""
};

function toUtcBoundary(value, endOfDay = false) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return null;
    }

    const time = endOfDay
        ? "23:59:59.999"
        : "00:00:00.000";

    const date = new Date(`${value}T${time}`);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    const localDate = [
        String(date.getFullYear()).padStart(4, "0"),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");

    if (localDate !== value) {
        return null;
    }

    const iso = date.toISOString();

    return /^\d{4}-/.test(iso)
        ? iso
        : null;
}

export function buildSearchParams(filters) {
    const params = {};
    const errors = {};

    for (const key of ["name", "venue", "category"]) {
        const value = filters[key].trim();

        if (value) {
            params[key] = value;
        }
    }

    for (const key of ["startDate", "endDate"]) {
        if (!filters[key]) {
            continue;
        }

        const value = toUtcBoundary(
            filters[key],
            key === "endDate"
        );

        if (value === null) {
            errors[key] = "Enter a valid date";
        } else {
            params[key] = value;
        }
    }

    if (
        params.startDate &&
        params.endDate &&
        params.startDate > params.endDate
    ) {
        errors.endDate =
            "End date must be on or after start date";
    }

    for (const key of ["minPrice", "maxPrice"]) {
        if (!filters[key].trim()) {
            continue;
        }

        const value = parseTicketPrice(filters[key]);

        if (value === null) {
            errors[key] =
                "Enter a price from ₹0 to ₹21,474,836.47 with up to 2 decimal places";
        } else {
            params[key] = value;
        }
    }

    if (
        params.minPrice !== undefined &&
        params.maxPrice !== undefined &&
        params.minPrice > params.maxPrice
    ) {
        errors.maxPrice =
            "Maximum price must be at least minimum price";
    }

    return { params, errors };
}