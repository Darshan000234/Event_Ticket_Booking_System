import { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../auth/authContext";
import { validateLogin } from "../auth/validation";
import { getApiErrorMessage } from "../api/client";

import AuthCard from "../components/auth/AuthCard";
import PasswordInput from "../components/auth/PasswordInput";

import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import ErrorMessage from "../components/ui/ErrorMessage";

export default function LoginPage() {
    const { login } = useAuth();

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

        const credentials = {
            email: formData.get("email").trim().toLowerCase(),
            password: formData.get("password")
        };

        const validationErrors = validateLogin(credentials);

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
            await login(credentials);
        } catch (error) {
            setServerError(
                getApiErrorMessage(
                    error,
                    "Unable to sign in. Please try again."
                )
            );
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    }

    return (
        <AuthCard
            title="Sign in"
            description="Welcome back. Sign in to discover events and manage your tickets."
            footer={
                <>
                    New to Evently?{" "}

                    <Link
                        to="/register"
                        state={{
                            from: location.state?.from
                        }}
                        className="
                            font-semibold text-brand-600
                            hover:text-brand-800 hover:underline
                        "
                    >
                        Create an account
                    </Link>
                </>
            }
        >
            {location.state?.registered && (
                <div
                    role="status"
                    className="
                        mb-5 rounded-lg border
                        border-emerald-200 bg-emerald-50
                        px-4 py-3 text-sm leading-6
                        text-emerald-800
                    "
                >
                    Account created successfully. Please sign in.
                </div>
            )}

            <form
                noValidate
                aria-label="Login form"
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
                        label="Email address"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        defaultValue={
                            location.state?.email || ""
                        }
                        error={errors.email}
                        required
                    />

                    <PasswordInput
                        name="password"
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        error={errors.password}
                        disabled={isSubmitting}
                        required
                    />

                    <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="mt-2 w-full"
                    >
                        {isSubmitting
                            ? "Signing in..."
                            : "Sign in"}
                    </Button>
                </fieldset>
            </form>
        </AuthCard>
    );
}