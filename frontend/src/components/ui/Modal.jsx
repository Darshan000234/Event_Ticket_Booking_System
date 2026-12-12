import { useEffect, useId, useRef } from "react";

import Button from "./Button";

export default function Modal({
    title,
    description,
    children,
    onClose,
    busy = false
}) {
    const dialogRef = useRef(null);

    const headingId = useId();
    const descriptionId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;

        dialog.showModal();

        dialog
            .querySelector("[data-initial-focus]")
            ?.focus();

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected &&
                !previousFocus.matches(":disabled")
            ) {
                previousFocus.focus();
            } else {
                document
                    .getElementById("main-content")
                    ?.focus();
            }
        };
    }, []);

    function handleCancel(event) {
        event.preventDefault();

        if (!busy) {
            onClose();
        }
    }

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={headingId}
            aria-describedby={
                description ? descriptionId : undefined
            }
            onCancel={handleCancel}
            className="
                fixed inset-0 m-auto
                max-h-[90dvh] w-[calc(100%-2rem)]
                max-w-lg overflow-y-auto
                rounded-2xl border border-slate-200
                bg-white p-0 text-slate-900 shadow-xl
                backdrop:bg-slate-900/50
            "
        >
            <div className="p-5 sm:p-7">
                <div className="mb-5 flex items-start justify-between gap-4">
                    <div>
                        <h2
                            id={headingId}
                            className="text-xl font-bold sm:text-2xl"
                        >
                            {title}
                        </h2>

                        {description && (
                            <p
                                id={descriptionId}
                                className="mt-2 text-sm leading-6 text-slate-600"
                            >
                                {description}
                            </p>
                        )}
                    </div>

                    <Button
                        variant="secondary"
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Close dialog"
                        className="shrink-0 px-3"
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
                            <path d="m6 6 12 12M18 6 6 18" />
                        </svg>
                    </Button>
                </div>

                {children}
            </div>
        </dialog>
    );
}