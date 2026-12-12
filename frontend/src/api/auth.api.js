import api from "./client";

export async function loginUser(credentials) {
    const response = await api.post(
        "/auth/login",
        credentials,
        { skipAuth: true }
    );

    return response.data;
}

export async function registerUser(userData) {
    const response = await api.post(
        "/auth/register",
        userData,
        { skipAuth: true }
    );

    return response.data.user;
}