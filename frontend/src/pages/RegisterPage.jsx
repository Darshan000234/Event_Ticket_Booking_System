import { useRef, useState } from "react";

import {
    Link,
    useLocation,
    useNavigate
} from "react-router-dom";

import { registerUser } from "../api/auth.api";
import { getApiErrorMessage } from "../api/client";
import { validateRegistration } from "../auth/validation";

import AuthCard from "../components/auth/AuthCard";
import PasswordInput from "../components/auth/PasswordInput";

import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import ErrorMessage from "../components/ui/ErrorMessage";

export default function RegisterPage() {
    const navigate = useNavigate();
    const location = useLocation();

    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const submittingRef = useRef(false);

    function handleChange(event) {
        const { name } = event.target;

        setErrors((current) => {
            if (!current[name]) {
                return current;
            }

            return {
                ...current,
                [name]: undefined
            };
        });

        setServerError("");
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submittingRef.current) {
            return;
        }

        const form = event.currentTarget;

        const formData = new FormData(form);

        const values = {
            name: formData.get("name").trim(),
            email: formData.get("email").trim().toLowerCase(),
            password: formData.get("password"),
            confirmPassword: formData.get("confirmPassword")
        };

        const validationErrors = validateRegistration(values);

        setErrors(validationErrors);
        setServerError("");

        const invalidFields = Object.keys(validationErrors);

        if (invalidFields.length > 0) {
            form.elements.namedItem(invalidFields[0])?.focus();
            return;
        }

        submittingRef.current = true;
        setIsSubmitting(true);

        try {
            const user = await registerUser({
                name: values.name,
                email: values.email,
                password: values.password
            });

            navigate("/login", {
                replace: true,
                state: {
                    registered: true,
                    email: user.email,
                    from: location.state?.from
                }
            });
        } catch (error) {
            setServerError(
                getApiErrorMessage(
                    error,
                    "Unable to create your account. Please try again."
                )
            );
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    }

    return (
        <AuthCard
            title="Create an account"
            description="Join Evently to discover upcoming events and book your next experience."
            footer={
                <>
                    Already have an account?{" "}

                    <Link
                        to="/login"
                        state={{
                            from: location.state?.from
                        }}
                        className="
                            font-semibold text-brand-600
                            hover:text-brand-800 hover:underline
                        "
                    >
                        Sign in
                    </Link>
                </>
            }
        >
            <form
                noValidate
                aria-label="Registration form"
                aria-busy={isSubmitting}
                onSubmit={handleSubmit}
                onChange={handleChange}
                className="space-y-5"
            >
                <ErrorMessage message={serverError} />

                <fieldset
                    disabled={isSubmitting}
                    className="space-y-4"
                >
                    <Input
                        label="Full name"
                        name="name"
                        autoComplete="name"
                        placeholder="Enter your full name"
                        error={errors.name}
                        required
                    />

                    <Input
                        label="Email address"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        error={errors.email}
                        required
                    />

                    <div>
                        <PasswordInput
                            name="password"
                            autoComplete="new-password"
                            placeholder="Create a password"
                            aria-describedby="password-requirements"
                            error={errors.password}
                            disabled={isSubmitting}
                            required
                        />

                        <p
                            id="password-requirements"
                            className="
                                mt-1.5 text-xs leading-5
                                text-slate-500
                            "
                        >
                            Use at least 8 characters and no
                            more than 72 UTF-8 bytes.
                        </p>
                    </div>

                    <PasswordInput
                        label="Confirm password"
                        name="confirmPassword"
                        autoComplete="new-password"
                        placeholder="Repeat your password"
                        error={errors.confirmPassword}
                        disabled={isSubmitting}
                        required
                    />

                    <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="mt-2 w-full"
                    >
                        {isSubmitting
                            ? "Creating account..."
                            : "Create account"}
                    </Button>
                </fieldset>
            </form>
        </AuthCard>
    );
}