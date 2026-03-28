import type { FastifyInstance } from "fastify";
import Auth from "./auth";

export function Public(app: FastifyInstance) {
  app.register(Auth);
}
