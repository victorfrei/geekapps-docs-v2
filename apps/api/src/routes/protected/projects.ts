import { prisma } from "../../lib/prisma.ts";
import type { FastifyInstance } from "fastify";
import z from "zod";

const requestProjectBody = z.object({
  name: z.string().min(1),
  slug: z
    .string()
    .min(3)
    .max(63)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().optional().nullable(),
  organization_slug: z.string(),
});

const requestUpdateProjectBody = z.object({
  name: z.string().min(1),
  slug: z.string(),
  description: z.string().optional().nullable(),
});

export default function Projects(app: FastifyInstance) {
  app.get(
    "/projects/:organization_id/:project_id",
    async function handler(req, reply) {
      const { organization_id, project_id } = req.params as {
        organization_id: string;
        project_id: string;
      };
      const project = await prisma.project.findUnique({
        where: {
          id: project_id,
          organization: {
            id: organization_id,
            members: {
              some: {
                user_id: req.user.id,
              },
            },
          },
        },
      });

      return project;
    },
  );

  app.get("/projects/:organization_id", async function handler(req, reply) {
    const { organization_id } = req.params as { organization_id: string };
    const projects = await prisma.project.findMany({
      where: {
        organization: {
          id: organization_id,
          members: {
            some: {
              user_id: req.user.id,
            },
          },
        },
      },
    });

    return projects;
  });

  app.get("/projects", async function handler(req, reply) {
    const projects = await prisma.project.findMany({
      where: {
        organization: {
          members: {
            some: {
              user_id: req.user.id,
            },
          },
        },
      },
    });

    return projects;
  });

  app.post("/projects", async function handler(req, reply) {
    const { success, data, error } = requestProjectBody.safeParse(req.body);

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const organization = await prisma.organization.findUnique({
      where: {
        slug: data.organization_slug,
      },
    });

    if (!organization) {
      return reply.status(400).send({ msg: "Organization not found" });
    }

    const project = await prisma.project.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        organization_id: organization.id,
        created_by_id: req.user.id,
      },
    });

    return reply.status(201).send(project);
  });

  app.patch("/projects", async function handler(req, reply) {
    const { success, data, error } = requestUpdateProjectBody.safeParse(
      req.body,
    );

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const updatedProject = await prisma.project.update({
      where: {
        slug: data.slug,
      },
      data: {
        name: data.name,
        description: data.description,
        updated_by_id: req.user.id,
      },
    });

    return updatedProject;
  });
}
