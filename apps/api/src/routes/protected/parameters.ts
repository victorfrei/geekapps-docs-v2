import { prisma } from "../../lib/prisma.ts";
import type { FastifyInstance } from "fastify";
import z from "zod";

const parameterLocationEnum = z.enum(["PATH", "QUERY", "HEADER", "BODY"]);

const requestParameterBody = z.object({
  route_id: z.string(),
  name: z.string().min(1),
  type: z.string().min(1),
  required: z.boolean().optional(),
  location: parameterLocationEnum,
  description: z.string().optional().nullable(),
  example: z.string().optional().nullable(),
});

const requestUpdateParameterBody = z.object({
  route_id: z.string(),
  parameter_id: z.string(),
  name: z.string().min(1),
  type: z.string().min(1),
  required: z.boolean(),
  location: parameterLocationEnum,
  description: z.string().optional().nullable(),
  example: z.string().optional().nullable(),
});

const requestDeleteParameterBody = z.object({
  route_id: z.string(),
  parameter_id: z.string(),
});

export default function Parameters(app: FastifyInstance) {
  app.get("/parameters/:route_id/:parameter_id", async function handler(req) {
    const { route_id, parameter_id } = req.params as {
      route_id: string;
      parameter_id: string;
    };

    const parameter = await prisma.parameter.findFirst({
      where: {
        id: parameter_id,
        route_id,
        route: {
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
      },
    });

    return parameter;
  });

  app.get("/parameters/:route_id", async function handler(req) {
    const { route_id } = req.params as { route_id: string };

    const parameters = await prisma.parameter.findMany({
      where: {
        route_id,
        route: {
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
      },
    });

    return parameters;
  });

  app.get("/parameters", async function handler(req) {
    const parameters = await prisma.parameter.findMany({
      where: {
        route: {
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
      },
    });

    return parameters;
  });

  app.post("/parameters", async function handler(req, reply) {
    const { success, data, error } = requestParameterBody.safeParse(req.body);

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const route = await prisma.route.findFirst({
      where: {
        id: data.route_id,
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

    if (!route) {
      return reply.status(400).send({ msg: "Route not found" });
    }

    const parameter = await prisma.parameter.create({
      data: {
        organization_id: route.organization_id,
        route_id: data.route_id,
        name: data.name,
        type: data.type,
        required: data.required,
        location: data.location,
        description: data.description,
        example: data.example,
      },
    });

    return reply.status(201).send(parameter);
  });

  app.patch("/parameters", async function handler(req, reply) {
    const { success, data, error } = requestUpdateParameterBody.safeParse(
      req.body,
    );

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const existingParameter = await prisma.parameter.findFirst({
      where: {
        id: data.parameter_id,
        route_id: data.route_id,
        route: {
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
      },
    });

    if (!existingParameter) {
      return reply.status(400).send({ msg: "Parameter not found" });
    }

    const updatedParameter = await prisma.parameter.update({
      where: {
        id: data.parameter_id,
      },
      data: {
        name: data.name,
        type: data.type,
        required: data.required,
        location: data.location,
        description: data.description,
        example: data.example,
      },
    });

    return updatedParameter;
  });

  app.delete("/parameters", async function handler(req, reply) {
    const { success, data, error } = requestDeleteParameterBody.safeParse(
      req.body,
    );

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const existingParameter = await prisma.parameter.findFirst({
      where: {
        id: data.parameter_id,
        route_id: data.route_id,
        route: {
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
      },
    });

    if (!existingParameter) {
      return reply.status(400).send({ msg: "Parameter not found" });
    }

    const parameter = await prisma.parameter.delete({
      where: {
        id: data.parameter_id,
      },
    });

    return parameter;
  });
}
