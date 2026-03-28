import { prisma } from "../../lib/prisma.ts";
import type { FastifyInstance } from "fastify";
import z from "zod";

const requestOrgBody = z.object({
  name: z.string().min(1),
  slug: z
    .string()
    .min(3)
    .max(63)
    .regex(/^[a-z0-9-]+$/),
  custom_domain: z.string().optional().nullable(),
});

const requestUpdateOrgBody = z.object({
  name: z.string().min(1),
  slug: z.string(),
  custom_domain: z.string().optional().nullable(),
});

export default function Organizations(app: FastifyInstance) {
  app.get("/orgs", async function handler(req, reply) {
    const orgs = await prisma.organization.findMany({
      where: {
        members: {
          some: {
            user_id: req.user.id,
          },
        },
      },
      include: {
        members: {
          select: {
            id: true,
            role: true,
            created_at: true,
            updated_at: true,
            user: {
              select: {
                email: true,
                name: true,
                id: true,
                created_at: true,
                updated_at: true,
              },
            },
          },
        },
      },
    });

    return orgs;
  });

  app.post("/orgs", async function handler(req, reply) {
    const { success, data, error } = requestOrgBody.safeParse(req.body);

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const org = await prisma.organization.create({
      data: {
        name: data.name,
        slug: data.slug,
        custom_domain: data.custom_domain,
        members: {
          create: {
            user_id: req.user.id,
            role: "OWNER",
          },
        },
      },
    });

    return reply.status(201).send(org);
  });

  app.patch("/orgs", async function handler(req, reply) {
    const { success, data, error } = requestUpdateOrgBody.safeParse(req.body);

    if (!success) {
      return reply.status(400).send({ erros: error.issues });
    }

    const updatedOrg = await prisma.organization.update({
      where: {
        slug: data.slug,
      },
      data: {
        custom_domain: data.custom_domain,
        name: data.name,
      },
    });

    return updatedOrg;
  });
}
