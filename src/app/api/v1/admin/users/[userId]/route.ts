import { z } from "zod";
import { withRole } from "@/middleware/with-role";
import { prisma } from "@/lib/prisma";
import { NotFoundError } from "@/lib/errors";
import { ok, handleApiError } from "@/lib/http";

const updateUserAdminSchema = z.object({
  role: z.enum(["customer", "seller", "joki", "admin"]).optional(),
  isActive: z.boolean().optional(),
});

export const PATCH = withRole<{ userId: string }>(
  ["admin"],
  async (req, context) => {
    try {
      const { userId } = await context.params;
      const input = updateUserAdminSchema.parse(await req.json());

      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) throw new NotFoundError("User tidak ditemukan");

      const updated = await prisma.user.update({
        where: { id: userId },
        data: input,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
        },
      });

      return ok(updated);
    } catch (error) {
      return handleApiError(error);
    }
  }
);