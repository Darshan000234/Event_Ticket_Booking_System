import { useState } from "react";

import Input from "../ui/Input";
import Button from "../ui/Button";

import {
    EMPTY_FILTERS,
    buildSearchParams
} from "../../utils/eventFilters";

export default function EventFilters({ onApply }) {
    const [filters, setFilters] = useState(EMPTY_FILTERS);

    const [errors, setErrors] = useState({});

    function handleChange(event) {
        const { name, value } = event.target;

        setFilters((current) => ({
            ...current,
            [name]: value
        }));

        setErrors((current) => ({
            ...current,
            [name]: undefined,

            ...(name === "startDate"
                ? { endDate: undefined }
                : {}),

            ...(name === "minPrice"
                ? { maxPrice: undefined }
                : {})
        }));
    }

    function handleSubmit(event) {
        event.preventDefault();

        const { params, errors } =
            buildSearchParams(filters);

        setErrors(errors);

        const invalidFields = Object.keys(errors);

        if (invalidFields.length > 0) {
            event.currentTarget.elements
                .namedItem(invalidFields[0])
                ?.focus();

            return;
        }

        onApply(params);
    }

    function handleReset() {
        setFilters(EMPTY_FILTERS);
        setErrors({});

        onApply({});
    }

    return (
        <form
            noValidate
            aria-label="Event filters"
            onSubmit={handleSubmit}
            className="
                rounded-xl border border-white
                bg-white p-4 shadow-sm sm:p-6
            "
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    label="Event name"
                    name="name"
                    type="search"
                    placeholder="Search concerts, conferences..."
                    value={filters.name}
                    onChange={handleChange}
                />

                <Input
                    label="Venue"
                    name="venue"
                    placeholder="Enter a venue or city"
                    value={filters.venue}
                    onChange={handleChange}
                />
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
                <div className="mb-4">
                    <h2 className="text-sm font-semibold text-slate-900">
                        Refine your search
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        Dates are interpreted in your local
                        timezone.
                    </p>
                </div>

                <div
                    className="
                        grid gap-4 sm:grid-cols-2
                        lg:grid-cols-5
                    "
                >
                    <Input
                        label="Category"
                        name="category"
                        list="event-categories"
                        placeholder="Any category"
                        value={filters.category}
                        onChange={handleChange}
                    />

                    <datalist id="event-categories">
                        <option value="CONCERT" />
                        <option value="CONFERENCE" />
                        <option value="SPORTS" />
                        <option value="THEATRE" />
                        <option value="WORKSHOP" />
                        <option value="FESTIVAL" />
                    </datalist>

                    <Input
                        label="Start date"
                        name="startDate"
                        type="date"
                        value={filters.startDate}
                        onChange={handleChange}
                        error={errors.startDate}
                    />

                    <Input
                        label="End date"
                        name="endDate"
                        type="date"
                        value={filters.endDate}
                        onChange={handleChange}
                        error={errors.endDate}
                    />

                    <Input
                        label="Minimum price (₹)"
                        name="minPrice"
                        type="text"
                        inputMode="decimal"
                        placeholder="0"
                        value={filters.minPrice}
                        onChange={handleChange}
                        error={errors.minPrice}
                    />

                    <Input
                        label="Maximum price (₹)"
                        name="maxPrice"
                        type="text"
                        inputMode="decimal"
                        placeholder="Any price"
                        value={filters.maxPrice}
                        onChange={handleChange}
                        error={errors.maxPrice}
                    />
                </div>
            </div>

            <div
                className="
                    mt-6 flex flex-wrap items-center
                    gap-3
                "
            >
                <Button
                    type="submit"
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
                        <circle cx="11" cy="11" r="7" />
                        <path d="m16 16 4 4" />
                    </svg>

                    Apply filters
                </Button>

                <Button
                    variant="secondary"
                    onClick={handleReset}
                    className="w-full sm:w-auto"
                >
                    Reset filters
                </Button>
            </div>
        </form>
    );
}