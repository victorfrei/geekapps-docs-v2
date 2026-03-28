import type { FastifyInstance } from "fastify";
import Organizations from "./organizations";
import Users from "./users";
import jwt from "jsonwebtoken";
const { verify } = jwt;
import { prisma } from "../../lib/prisma.ts";
import Auth from "./Auth";
import Projects from "./projects";
import ApiVersions from "./api-versions";
import Routes from "./routes";
import Parameters from "./parameters";
import Responses from "./responses";

export function Protected(app: FastifyInstance) {
  app.addHook("preHandler", async (req, reply) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return reply.status(401).send({ erro: "Não autorizado" });
    }

    const [, token] = authHeader.split("Bearer ");

    if (!token) {
      return reply.status(401).send({ erro: "Não autorizado" });
    }

    const jwtPayload = verify(token, process.env.JWT_SECRET!) as {
      sid: string;
      sub: string;
    };

    if (!jwtPayload.sid || !jwtPayload.sub) {
      return reply.status(401).send({ erro: "Não autorizado" });
    }

    const user = await prisma.user.findUnique({
      where: {
        id: jwtPayload.sub,
      },
      select: {
        email: true,
        name: true,
        id: true,
        created_at: true,
        updated_at: true,
      },
    });

    if (!user) {
      return reply.status(401).send({ erro: "Não autorizado" });
    }

    req.user = user!;
  });

  app.register(Users);
  app.register(Organizations);
  app.register(Auth);
  app.register(Projects);
  app.register(ApiVersions);
  app.register(Routes);
  app.register(Parameters);
  app.register(Responses);
}
