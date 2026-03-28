import { prisma } from "../../lib/prisma.ts";
import type { FastifyInstance } from "fastify";
import z from "zod";

const httpMethodEnum = z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]);

const requestRouteBody = z.object({
  api_version_id: z.string(),
  method: httpMethodEnum,
  path: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional().nullable(),
});

const requestUpdateRouteBody = z.object({
  api_version_id: z.string(),
  route_id: z.string(),
  method: httpMethodEnum,
  path: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional().nullable(),
});

const requestDeleteRouteBody = z.object({
  api_version_id: z.string(),
  route_id: z.string(),
});

export default function Routes(app: FastifyInstance) {
  app.get("/routes/:api_version_id/:route_id", async function handler(req) {
    const { api_version_id, route_id } = req.params as {
      api_version_id: string;
      route_id: string;
    };

    const route = await prisma.route.findFirst({
      where: {
        id: route_id,
        api_version_id,
        api_version: {
          project: {
            organization: {
              members: {
                some: {
                  user_id: req.user.id,
                },
              },
            },
          },
        },
      },
    });

    return route;
  });

  app.get("/routes/:api_version_id", async function handler(req) {
    const { api_version_id } = req.params as { api_version_id: string };

    const routes = await prisma.route.findMany({
      where: {
        api_version_id,
        api_version: {
          project: {
            organization: {
              members: {
                some: {
                  user_id: req.user.id,
                },
              },
            },
          },
        },
      },
    });

    return routes;
  });

  app.get("/routes", async function handler(req) {
    const routes = await prisma.route.findMany({
      where: {
        api_version: {
          project: {
            organization: {
              members: {
                some: {
                  user_id: req.user.id,
                },
              },
            },
          },
        },
      },
    });

    return routes;
  });

  app.post("/routes", async function handler(req, reply) {
    const { success, data, error } = requestRouteBody.safeParse(req.body);

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const apiVersion = await prisma.apiVersion.findFirst({
      where: {
        id: data.api_version_id,
        project: {
          organization: {
            members: {
              some: {
                user_id: req.user.id,
              },
            },
          },
        },
      },
    });

    if (!apiVersion) {
      return reply.status(400).send({ msg: "Api version not found" });
    }

    const route = await prisma.route.create({
      data: {
        organization_id: apiVersion.organization_id,
        api_version_id: data.api_version_id,
        method: data.method,
        path: data.path,
        title: data.title,
        description: data.description,
      },
    });

    return reply.status(201).send(route);
  });

  app.patch("/routes", async function handler(req, reply) {
    const { success, data, error } = requestUpdateRouteBody.safeParse(req.body);

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const existingRoute = await prisma.route.findFirst({
      where: {
        id: data.route_id,
        api_version_id: data.api_version_id,
        api_version: {
          project: {
            organization: {
              members: {
                some: {
                  user_id: req.user.id,
                },
              },
            },
          },
        },
      },
    });

    if (!existingRoute) {
      return reply.status(400).send({ msg: "Route not found" });
    }

    const updatedRoute = await prisma.route.update({
      where: {
        id: data.route_id,
      },
      data: {
        method: data.method,
        path: data.path,
        title: data.title,
        description: data.description,
      },
    });

    return updatedRoute;
  });

  app.delete("/routes", async function handler(req, reply) {
    const { success, data, error } = requestDeleteRouteBody.safeParse(req.body);

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const existingRoute = await prisma.route.findFirst({
      where: {
        id: data.route_id,
        api_version_id: data.api_version_id,
        api_version: {
          project: {
            organization: {
              members: {
                some: {
                  user_id: req.user.id,
                },
              },
            },
          },
        },
      },
    });

    if (!existingRoute) {
      return reply.status(400).send({ msg: "Route not found" });
    }

    const route = await prisma.route.delete({
      where: {
        id: data.route_id,
      },
    });

    return route;
  });
}
