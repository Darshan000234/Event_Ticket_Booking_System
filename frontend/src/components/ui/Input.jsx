import { useId } from "react";

export default function Input({
    label,
    error,
    id,
    required = false,
    className = "",
    ...props
}) {
    const generatedId = useId();

    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;

    return (
        <div className="flex flex-col gap-1.5">
            <label
                htmlFor={inputId}
                className="text-sm font-medium text-slate-700"
            >
                {label}

                {required && (
                    <span
                        className="ml-1 text-red-600"
                        aria-hidden="true"
                    >
                        *
                    </span>
                )}
            </label>

            <input
                {...props}
                id={inputId}
                required={required}
                aria-invalid={Boolean(error)}
                aria-describedby={
                    error
                        ? errorId
                        : props["aria-describedby"]
                }
                className={`
                    min-h-11 w-full rounded-lg border
                    bg-white px-3.5 py-2.5 text-sm
                    text-slate-900
                    placeholder:text-slate-400
                    disabled:cursor-not-allowed
                    disabled:bg-slate-100
                    ${
                        error
                            ? "border-red-500"
                            : "border-slate-300"
                    }
                    ${className}
                `}
            />

            {error && (
                <p
                    id={errorId}
                    className="text-sm text-red-600"
                >
                    {error}
                </p>
            )}
        </div>
    );
}