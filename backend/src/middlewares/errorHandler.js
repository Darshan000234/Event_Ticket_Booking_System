import { AppError } from "../errors/app.error.js";

export function errorHandler(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "Invalid JSON request body"
        });
    }

    if (error.type === "entity.too.large") {
        return res.status(413).json({
            message: "Request body is too large"
        });
    }

    if (error instanceof AppError) {
        return res.status(error.statusCode).json({
            message: error.message
        });
    }

    // Log unexpected errors for debugging.
    console.error("Unexpected backend error:", error);

    return res.status(500).json({
        message: "Internal server error"
    });
}