const variants = {
    primary:
        "bg-brand-600 text-white hover:bg-brand-700",

    secondary:
        "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",

    danger:
        "bg-red-600 text-white hover:bg-red-700"
};

export default function Button({
    children,
    type = "button",
    variant = "primary",
    disabled = false,
    className = "",
    ...props
}) {
    return (
        <button
            {...props}
            type={type}
            disabled={disabled}
            className={`
                inline-flex min-h-10 items-center justify-center
                gap-2 rounded-lg px-4 py-2.5
                text-sm font-semibold transition-colors
                disabled:cursor-not-allowed disabled:opacity-50
                ${variants[variant] ?? variants.primary}
                ${className}
            `}
        >
            {children}
        </button>
    );
}