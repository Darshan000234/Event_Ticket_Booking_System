import {
    registerUser,
    loginUser
} from "../services/auth.service.js";

export async function register(req, res, next) {

    try {

        const user = await registerUser(req.body);

        return res.status(201).json({ user });

    } catch (error) {

        next(error);

    }

}

export async function login(req, res, next) {

    try {

        const result = await loginUser(req.body);

        return res.status(200).json(result);

    } catch (error) {

        next(error);

    }

}