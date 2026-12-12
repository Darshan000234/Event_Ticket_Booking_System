export default function EmptyState({
    title,
    description,
    action
}) {
    return (
        <div
            className="
                rounded-xl border border-slate-200
                bg-white px-6 py-12 text-center
            "
        >
            <div
                className="
                    mx-auto mb-4 flex h-12 w-12
                    items-center justify-center
                    rounded-xl bg-indigo-50
                    text-brand-600
                "
            >
                <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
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
            </div>

            <h2 className="text-lg font-semibold text-slate-900">
                {title}
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
                {description}
            </p>

            {action && (
                <div className="mt-6">
                    {action}
                </div>
            )}
        </div>
    );
}