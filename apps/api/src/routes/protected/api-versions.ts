import { prisma } from "../../lib/prisma.ts";
import type { FastifyInstance } from "fastify";
import z from "zod";

const requestApiVersionBody = z.object({
  project_id: z.string(),
  version: z.string().min(1),
  is_default: z.boolean().optional(),
});

const requestUpdateApiVersionBody = z.object({
  project_id: z.string(),
  version: z.string().min(1),
  is_default: z.boolean(),
});

const requestDeleteApiVersionBody = z.object({
  project_id: z.string(),
  version: z.string().min(1),
});

export default function ApiVersions(app: FastifyInstance) {
  app.get(
    "/api_versions/:project_id/:api_version_id",
    async function handler(req, reply) {
      const { project_id, api_version_id } = req.params as {
        project_id: string;
        api_version_id: string;
      };

      const apiVersion = await prisma.apiVersion.findFirst({
        where: {
          id: api_version_id,
          project_id,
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

      return apiVersion;
    },
  );

  app.get("/api_versions/:project_id", async function handler(req, reply) {
    const { project_id } = req.params as { project_id: string };

    const apiVersions = await prisma.apiVersion.findMany({
      where: {
        project_id,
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

    return apiVersions;
  });

  app.get("/api_versions", async function handler(req, reply) {
    const apiVersions = await prisma.apiVersion.findMany({
      where: {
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

    return apiVersions;
  });

  app.post("/api_versions", async function handler(req, reply) {
    const { success, data, error } = requestApiVersionBody.safeParse(req.body);

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const project = await prisma.project.findFirst({
      where: {
        id: data.project_id,
        organization: {
          members: {
            some: {
              user_id: req.user.id,
            },
          },
        },
      },
    });

    if (!project) {
      return reply.status(400).send({ msg: "Project not found" });
    }

    if (data.is_default) {
      const [, apiVersion] = await prisma.$transaction([
        prisma.apiVersion.updateMany({
          where: {
            project_id: data.project_id,
          },
          data: {
            is_default: false,
          },
        }),
        prisma.apiVersion.create({
          data: {
            organization_id: project.organization_id,
            project_id: data.project_id,
            version: data.version,
            is_default: true,
          },
        }),
      ]);

      return reply.status(201).send(apiVersion);
    }

    const apiVersion = await prisma.apiVersion.create({
      data: {
        organization_id: project.organization_id,
        project_id: data.project_id,
        version: data.version,
        is_default: data.is_default,
      },
    });

    return reply.status(201).send(apiVersion);
  });

  app.patch("/api_versions", async function handler(req, reply) {
    const { success, data, error } = requestUpdateApiVersionBody.safeParse(
      req.body,
    );

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const existingApiVersion = await prisma.apiVersion.findFirst({
      where: {
        project_id: data.project_id,
        version: data.version,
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

    if (!existingApiVersion) {
      return reply.status(400).send({ msg: "Api version not found" });
    }

    if (data.is_default) {
      const [, apiVersion] = await prisma.$transaction([
        prisma.apiVersion.updateMany({
          where: {
            project_id: data.project_id,
          },
          data: {
            is_default: false,
          },
        }),
        prisma.apiVersion.update({
          where: {
            project_id_version: {
              project_id: data.project_id,
              version: data.version,
            },
          },
          data: {
            is_default: true,
          },
        }),
      ]);

      return apiVersion;
    }

    const apiVersion = await prisma.apiVersion.update({
      where: {
        project_id_version: {
          project_id: data.project_id,
          version: data.version,
        },
      },
      data: {
        is_default: false,
      },
    });

    return apiVersion;
  });

  app.delete("/api_versions", async function handler(req, reply) {
    const { success, data, error } = requestDeleteApiVersionBody.safeParse(
      req.body,
    );

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const existingApiVersion = await prisma.apiVersion.findFirst({
      where: {
        project_id: data.project_id,
        version: data.version,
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

    if (!existingApiVersion) {
      return reply.status(400).send({ msg: "Api version not found" });
    }

    const apiVersion = await prisma.apiVersion.delete({
      where: {
        project_id_version: {
          project_id: data.project_id,
          version: data.version,
        },
      },
    });

    return apiVersion;
  });
}
