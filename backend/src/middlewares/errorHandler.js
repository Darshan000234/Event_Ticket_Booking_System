import { AppError } from "../errors/app.error.js";

export function errorHandler(error, req, res, next) {

    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof AppError) {

        return res.status(error.statusCode).json({
            message: error.message
        });

    }

    return res.status(500).json({
        message: "Internal server error"
    });

}