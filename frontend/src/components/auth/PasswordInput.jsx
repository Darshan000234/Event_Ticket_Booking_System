import { useId, useState } from "react";

import Input from "../ui/Input";

export default function PasswordInput({
    label = "Password",
    id,
    disabled = false,
    ...props
}) {
    const generatedId = useId();

    const inputId = id ?? generatedId;

    const [visible, setVisible] = useState(false);

    return (
        <div className="relative">
            <Input
                {...props}
                id={inputId}
                label={label}
                disabled={disabled}
                type={visible ? "text" : "password"}
            />

            <button
                type="button"
                disabled={disabled}
                aria-controls={inputId}
                aria-label={
                    `${visible ? "Hide" : "Show"} ${label.toLowerCase()}`
                }
                onClick={() => {
                    setVisible((current) => !current);
                }}
                className="
                    absolute right-0 top-0
                    rounded px-1 text-sm font-semibold
                    text-brand-600 hover:text-brand-800
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                "
            >
                {visible ? "Hide" : "Show"}
            </button>
        </div>
    );
}