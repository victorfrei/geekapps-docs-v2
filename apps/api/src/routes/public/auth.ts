import { prisma } from "../../lib/prisma.ts";
import { compare, hash } from "bcrypt";
import { randomUUID } from "crypto";
import type { FastifyInstance } from "fastify";
import jwt from "jsonwebtoken";
const { sign } = jwt;
import { z } from "zod";

const requestUserBodyCreate = z.object({
  name: z.string().min(1, "Nome precisa ter pelo menos 1 caractere"),
  email: z.email("Email inválido"),
  password: z.string().min(1, "A senha precisa ter pelo menos 1 caractere"),
});

const requestUserBodyLogin = z.object({
  email: z.email("Email inválido"),
  password: z.string().min(1, "A senha precisa ter pelo menos 1 caractere"),
});

export default function Auth(app: FastifyInstance) {
  app.post("/auth/register", async function handler(req, reply) {
    const { success, data, error } = requestUserBodyCreate.safeParse(req.body);

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const password_hash = await hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        id: randomUUID(),
        name: data.name,
        email: data.email,
        password_hash,
        created_at: new Date(),
        updated_at: new Date(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        created_at: true,
        updated_at: true,
      },
    });

    return reply.status(201).send(user);
  });

  app.post("/auth/login", async function handler(req, reply) {
    const { success, data, error } = requestUserBodyLogin.safeParse(req.body);

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const user = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (!user) {
      return reply.status(404).send({ erro: "Usuário não encontrado" });
    }

    const isValidPassword = await compare(data.password, user.password_hash);

    if (!isValidPassword) {
      return reply.status(401).send({ erro: "Senha incorreta" });
    }

    const session = await prisma.session.create({
      data: {
        user_id: user.id,
        expires_at: new Date(new Date().setMonth(new Date().getMonth() + 1)),
        ip_address: req.headers["x-forwarded-for"]?.toString() ?? req.ip,
        user_agent: req.headers["user-agent"],
      },
    });

    const token = sign(
      {
        sid: session.id,
        sub: user.id,
      },
      process.env.JWT_SECRET!,
      {
        expiresIn: "7d",
      },
    );

    return reply
      .status(200)
      .send({ message: "Login realizado com sucesso", token });
  });

  app.get("/auth/sessions", async function handler(req, reply) {
    const sessions = await prisma.session.findMany({
      include: {
        user: {
          select: {
            email: true,
            name: true,
            id: true,
            created_at: true,
            updated_at: true,
          },
        },
      },
    });

    return sessions;
  });
}
