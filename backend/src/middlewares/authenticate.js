import jwt from "jsonwebtoken";

export function authenticate(req, res, next) {

    const authorization = req.headers.authorization;

    if (!authorization) {
        return res.status(401).json({
            message: "Authentication required"
        });
    }

    const [scheme, token, extra] = authorization.split(" ");

    if (scheme !== "Bearer" || !token || extra !== undefined) {
        return res.status(401).json({
            message: "Invalid authorization header"
        });
    }

    let payload;

    try {

        payload = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"]
            }
        );

    } catch (error) {

        return res.status(401).json({
            message: "Invalid or expired token"
        });

    }

    if (
        typeof payload !== "object" ||
        payload === null ||
        typeof payload.sub !== "string" ||
        !/^[1-9]\d*$/.test(payload.sub) ||
        !Number.isSafeInteger(Number(payload.sub)) ||
        !["USER", "ADMIN"].includes(payload.role)
    ) {
        return res.status(401).json({
            message: "Invalid token payload"
        });
    }

    req.user = {
        id: Number(payload.sub),
        role: payload.role
    };

    next();
}