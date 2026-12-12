export default function LoadingSpinner({
    message = "Loading..."
}) {
    return (
        <div
            role="status"
            className="flex items-center justify-center gap-3 py-8"
        >
            <span
                aria-hidden="true"
                className="
                    h-5 w-5 rounded-full
                    border-2 border-indigo-200
                    border-t-brand-600
                    motion-safe:animate-spin
                "
            />

            <span className="text-sm text-slate-600">
                {message}
            </span>
        </div>
    );
}