import { useId } from "react";

export default function AuthCard({
    title,
    description,
    children,
    footer
}) {
    const headingId = useId();

    return (
        <section
            aria-labelledby={headingId}
            className="mx-auto w-full max-w-md py-4 sm:py-8"
        >
            <div
                className="
                    rounded-2xl border border-slate-200
                    bg-white p-6 shadow-sm sm:p-8
                "
            >
                <div className="mb-7">
                    <h1
                        id={headingId}
                        className="
                            text-2xl font-bold tracking-tight
                            text-slate-900 sm:text-3xl
                        "
                    >
                        {title}
                    </h1>

                    <p className="mt-2 text-sm leading-6 text-slate-600">
                        {description}
                    </p>
                </div>

                {children}

                {footer && (
                    <div
                        className="
                            mt-6 border-t border-slate-200
                            pt-5 text-center text-sm
                            text-slate-600
                        "
                    >
                        {footer}
                    </div>
                )}
            </div>
        </section>
    );
}