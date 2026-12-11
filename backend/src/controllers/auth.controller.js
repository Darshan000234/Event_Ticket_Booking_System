import { registerUser } from "../services/auth.service";

export async function register(req,res) {
    try {
        const user = await registerUser(req.body);
        return res.status(201).json({
            user
        })
    } catch (error) {
        console.log(error);
        
        return res.status(500).json({
            message : "Internal server error"
        })
    }
}