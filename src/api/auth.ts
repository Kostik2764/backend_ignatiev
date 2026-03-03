import express, { Request, Response } from "express";
import { hashPass } from "../utils/hashPass";
import prisma from "../db";
import bcrypt from "bcrypt";

const router = express.Router();

// Регистрация
router.post("/register", async (req: Request, res: Response) => {
  try {
    const { username, email, password } = req.body;
    
    if (!email || !password || !username) {
      return res.status(400).json({ error: "Заполните все поля" });
    }

    // Проверяем, есть ли уже такой пользователь
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email },
          { username: username }
        ]
      }
    });

    if (existingUser) {
      return res.status(400).json({ error: "Пользователь уже существует" });
    }

    const hashedPass = await hashPass(password);
    const newUser = await prisma.user.create({
      data: { username, email, password: hashedPass }
    });

    // Возвращаем пользователя (без пароля)
    const { password: _, ...userWithoutPass } = newUser;
    return res.status(201).json(userWithoutPass);
    
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

// Логин - просто проверяем и возвращаем пользователя
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: "Заполните все поля" });
    }

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(400).json({ error: "Неверный email или пароль" });
    }

    const isValidPass = await bcrypt.compare(password, user.password);
    if (!isValidPass) {
      return res.status(400).json({ error: "Неверный email или пароль" });
    }

    // Возвращаем пользователя (без пароля)
    const { password: _, ...userWithoutPass } = user;
    return res.json(userWithoutPass);
    
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

export default router;