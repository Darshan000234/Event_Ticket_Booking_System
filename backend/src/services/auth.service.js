import bcrypt from "bcrypt";
import prisma from "../config/database.js";

export async function registerUser(userData){
    const passwordHash = await bcrypt.hash(
        userData.password,
        10
    );

    const user = await prisma.user.create({
        data : {
            name : userData.name,
            email : userData.email,
            passwordHash,
            role : "USER"
        },
        select: {
            id : true,
            name : true,
            email : true,
            role : true
        }
    });

    return user;
};