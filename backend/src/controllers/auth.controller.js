import { registerUser, AuthError, loginUser } from "../services/auth.service";

function handleAuthError(error,res){
    if (error instanceof Error){
        return res.status(error.statusCode).json({
            message: error.message 
        });
    }

    return res.status(500).json({
        message: "Internal server Error" 
    });
};

export async function register(req, res) {
  try {
    const user = await registerUser(req.body);
    return res.status(201).json({
      user,
    });
  } catch (error) {
    return handleAuthError(error, res);
  }
}

export async function login(req, res) {

    try {

        const result = await loginUser(req.body);

        return res.status(200).json(result);

    } catch (error) {

        return handleAuthError(error, res);
    }

}