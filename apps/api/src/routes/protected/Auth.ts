import { prisma } from "../../lib/prisma.ts";
import type { FastifyInstance } from "fastify";

export default function Auth(app: FastifyInstance) {
  app.get("/auth/me", async function handler(req, reply) {
    const user = await prisma.user.findUnique({
      where: {
        email: req.user.email,
      },
      select: {
        id: true,
        name: true,
        email: true,
        created_at: true,
        updated_at: true,
      },
    });

    return user;
  });
}
