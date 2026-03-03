import express, { Request, Response } from "express";
import prisma from "../db";

const router = express.Router();

// Создать пост
router.post("/", async (req: Request, res: Response) => {
  try {
    const { title, content, userId } = req.body;
    
    if (!title || !userId) {
      return res.status(400).json({ error: "Нужен title и userId" });
    }

    // Проверяем, существует ли пользователь
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(400).json({ error: "Пользователь не найден" });
    }

    const post = await prisma.post.create({
      data: {
        title,
        content: content || "",
        authorId: userId
      }
    });

    return res.status(201).json(post);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Ошибка при создании поста" });
  }
});

// Получить все посты пользователя
router.get("/user/:userId", async (req: Request, res: Response) => {
  try {
    // Явно преобразуем в строку, потом в число
    const userId = parseInt(String(req.params.userId), 10);
    
    if (isNaN(userId)) {
      return res.status(400).json({ error: "Некорректный ID пользователя" });
    }
    
    const posts = await prisma.post.findMany({
      where: { authorId: userId },
      orderBy: { id: "desc" }
    });
    
    return res.json(posts);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Ошибка при получении постов" });
  }
});

// Получить все посты (всех пользователей)
router.get("/", async (req: Request, res: Response) => {
  try {
    const posts = await prisma.post.findMany({
      include: {
        author: {
          select: { username: true, email: true }
        }
      },
      orderBy: { id: "desc" }
    });
    
    return res.json(posts);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Ошибка при получении постов" });
  }
});

// Получить один пост
router.get("/:id", async (req: Request, res: Response) => {
  try {
    // Явно преобразуем в строку, потом в число
    const postId = parseInt(String(req.params.id), 10);
    
    if (isNaN(postId)) {
      return res.status(400).json({ error: "Некорректный ID поста" });
    }
    
    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: {
          select: { username: true, email: true }
        }
      }
    });

    if (!post) {
      return res.status(404).json({ error: "Пост не найден" });
    }

    return res.json(post);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Ошибка при получении поста" });
  }
});

// Обновить пост (проверяем, что это автор)
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const postId = parseInt(String(req.params.id), 10);
    const { title, content, userId } = req.body;

    if (isNaN(postId)) {
      return res.status(400).json({ error: "Некорректный ID поста" });
    }

    if (!userId) {
      return res.status(400).json({ error: "Нужен userId" });
    }

    // Проверяем, существует ли пост
    const existingPost = await prisma.post.findUnique({
      where: { id: postId }
    });

    if (!existingPost) {
      return res.status(404).json({ error: "Пост не найден" });
    }

    // Проверяем, что это автор поста
    if (existingPost.authorId !== userId) {
      return res.status(403).json({ error: "Это не ваш пост" });
    }

    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: { title, content }
    });

    return res.json(updatedPost);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Ошибка при обновлении поста" });
  }
});

// Удалить пост (проверяем, что это автор)
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const postId = parseInt(String(req.params.id), 10);
    const { userId } = req.body;

    if (isNaN(postId)) {
      return res.status(400).json({ error: "Некорректный ID поста" });
    }

    if (!userId) {
      return res.status(400).json({ error: "Нужен userId" });
    }

    // Проверяем, существует ли пост
    const existingPost = await prisma.post.findUnique({
      where: { id: postId }
    });

    if (!existingPost) {
      return res.status(404).json({ error: "Пост не найден" });
    }

    // Проверяем, что это автор поста
    if (existingPost.authorId !== userId) {
      return res.status(403).json({ error: "Это не ваш пост" });
    }

    await prisma.post.delete({
      where: { id: postId }
    });

    return res.json({ message: "Пост удален" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Ошибка при удалении поста" });
  }
});

export default router;