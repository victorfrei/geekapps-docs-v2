import "fastify";

declare module "fastify" {
  interface FastifyRequest {
    user: {
      id: string;
      name: string;
      email: string;
      created_at: Date;
      updated_at: Date;
    };
  }
}
