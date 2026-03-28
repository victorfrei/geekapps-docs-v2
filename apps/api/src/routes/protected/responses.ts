import { Prisma } from "../../generated/prisma/client.ts";
import { prisma } from "../../lib/prisma.ts";
import type { FastifyInstance } from "fastify";
import z from "zod";

const requestResponseBody = z.object({
  route_id: z.string(),
  status_code: z.number().int(),
  description: z.string().optional().nullable(),
  body_schema: z.string().optional().nullable(),
  example: z.string().optional().nullable(),
});

const requestUpdateResponseBody = z.object({
  route_id: z.string(),
  response_id: z.string(),
  status_code: z.number().int(),
  description: z.string().optional().nullable(),
  body_schema: z.string().optional().nullable(),
  example: z.string().optional().nullable(),
});

const requestDeleteResponseBody = z.object({
  route_id: z.string(),
  response_id: z.string(),
});

function parseJsonField(
  value: string | null | undefined,
  fieldName: string,
): {
  success: true;
  data: Prisma.NullableJsonNullValueInput | Prisma.InputJsonValue | undefined;
} | {
  success: false;
  error: string;
} {
  if (value === undefined) {
    return { success: true, data: undefined };
  }

  if (value === null) {
    return { success: true, data: Prisma.DbNull };
  }

  try {
    const parsed = JSON.parse(value);

    if (parsed === null) {
      return { success: true, data: Prisma.JsonNull };
    }

    return { success: true, data: parsed as Prisma.InputJsonValue };
  } catch {
    return { success: false, error: `Invalid JSON in ${fieldName}` };
  }
}

export default function Responses(app: FastifyInstance) {
  app.get("/responses/:route_id/:response_id", async function handler(req) {
    const { route_id, response_id } = req.params as {
      route_id: string;
      response_id: string;
    };

    const response = await prisma.response.findFirst({
      where: {
        id: response_id,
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

    return response;
  });

  app.get("/responses/:route_id", async function handler(req) {
    const { route_id } = req.params as { route_id: string };

    const responses = await prisma.response.findMany({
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

    return responses;
  });

  app.get("/responses", async function handler(req) {
    const responses = await prisma.response.findMany({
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

    return responses;
  });

  app.post("/responses", async function handler(req, reply) {
    const { success, data, error } = requestResponseBody.safeParse(req.body);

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

    const parsedBodySchema = parseJsonField(data.body_schema, "body_schema");
    if (!parsedBodySchema.success) {
      return reply.status(400).send({ msg: parsedBodySchema.error });
    }

    const parsedExample = parseJsonField(data.example, "example");
    if (!parsedExample.success) {
      return reply.status(400).send({ msg: parsedExample.error });
    }

    const response = await prisma.response.create({
      data: {
        organization_id: route.organization_id,
        route_id: data.route_id,
        status_code: data.status_code,
        description: data.description,
        body_schema: parsedBodySchema.data,
        example: parsedExample.data,
      },
    });

    return reply.status(201).send(response);
  });

  app.patch("/responses", async function handler(req, reply) {
    const { success, data, error } = requestUpdateResponseBody.safeParse(
      req.body,
    );

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const existingResponse = await prisma.response.findFirst({
      where: {
        id: data.response_id,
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

    if (!existingResponse) {
      return reply.status(400).send({ msg: "Response not found" });
    }

    const parsedBodySchema = parseJsonField(data.body_schema, "body_schema");
    if (!parsedBodySchema.success) {
      return reply.status(400).send({ msg: parsedBodySchema.error });
    }

    const parsedExample = parseJsonField(data.example, "example");
    if (!parsedExample.success) {
      return reply.status(400).send({ msg: parsedExample.error });
    }

    const updatedResponse = await prisma.response.update({
      where: {
        id: data.response_id,
      },
      data: {
        status_code: data.status_code,
        description: data.description,
        body_schema: parsedBodySchema.data,
        example: parsedExample.data,
      },
    });

    return updatedResponse;
  });

  app.delete("/responses", async function handler(req, reply) {
    const { success, data, error } = requestDeleteResponseBody.safeParse(
      req.body,
    );

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const existingResponse = await prisma.response.findFirst({
      where: {
        id: data.response_id,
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

    if (!existingResponse) {
      return reply.status(400).send({ msg: "Response not found" });
    }

    const response = await prisma.response.delete({
      where: {
        id: data.response_id,
      },
    });

    return response;
  });
}
