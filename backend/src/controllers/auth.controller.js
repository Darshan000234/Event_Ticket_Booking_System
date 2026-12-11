import { registerUser, AuthError, loginUser } from "../services/auth.service";

export async function register(req, res) {
  try {
    const user = await registerUser(req.body);
    return res.status(201).json({
      user,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

export async function login(req, res) {

    try {

        const result = await loginUser(req.body);

        return res.status(200).json(result);

    } catch (error) {

        if (error instanceof AuthError) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: "Internal server error"
        });

    }

}