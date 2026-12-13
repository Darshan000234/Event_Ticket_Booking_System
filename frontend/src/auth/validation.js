const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;

function getPasswordByteLength(password) {
    return new TextEncoder().encode(password).length;
}

function validateEmail(email) {
    if (!email.trim()) {
        return "Email is required";
    }

    if (!EMAIL_PATTERN.test(email.trim())) {
        return "Enter a valid email address";
    }

    return undefined;
}

function validatePassword(password, isRegistration) {
    if (!password.length) {
        return "Password is required";
    }

    if (
        isRegistration &&
        password.length < MIN_PASSWORD_LENGTH
    ) {
        return "Password must contain at least 8 characters";
    }

    if (
        getPasswordByteLength(password) > MAX_PASSWORD_BYTES
    ) {
        return "Your password is too long. Please use a shorter password.";
    }

    return undefined;
}

export function validateRegistration(values) {
    const errors = {};

    if (!values.name.trim()) {
        errors.name = "Name is required";
    }

    const emailError = validateEmail(values.email);

    if (emailError) {
        errors.email = emailError;
    }

    const passwordError = validatePassword(
        values.password,
        true
    );

    if (passwordError) {
        errors.password = passwordError;
    }

    if (!values.confirmPassword.length) {
        errors.confirmPassword = "Please confirm your password";
    } else if (
        values.password !== values.confirmPassword
    ) {
        errors.confirmPassword = "Passwords do not match";
    }

    return errors;
}

export function validateLogin(values) {
    const errors = {};

    const emailError = validateEmail(values.email);

    if (emailError) {
        errors.email = emailError;
    }

    const passwordError = validatePassword(
        values.password,
        false
    );

    if (passwordError) {
        errors.password = passwordError;
    }

    return errors;
}