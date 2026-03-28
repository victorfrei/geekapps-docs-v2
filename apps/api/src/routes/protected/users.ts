import { prisma } from "../../lib/prisma.ts";
import type { FastifyInstance } from "fastify";

export default function Users(app: FastifyInstance) {
  app.get("/users", async function handler(req, reply) {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        created_at: true,
        updated_at: true,
      },
    });

    return users;
  });
}
