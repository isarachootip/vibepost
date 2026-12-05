"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getActiveWorkspaceContext } from "@/lib/actions/workspace";
import {
  findWorkspaceBrandProfile,
  upsertWorkspaceBrandProfile,
} from "@/lib/repositories/brand-profile.repository";
import {
  saveWorkspaceBrandProfileSchema,
  type WorkspaceBrandProfileDTO,
} from "@/lib/validations/brand-profile.schema";

async function requireWorkspaceAdmin(workspaceId: string): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.email) return false;

  const dbUser = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true, role: true },
  });
  if (!dbUser) return false;
  if (dbUser.role === "ADMIN") return true;

  const member = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId: dbUser.id, workspaceId } },
    select: { role: true },
  });
  return member?.role === "ADMIN";
}

export async function getActiveWorkspaceBrandProfileAction(): Promise<{
  success: boolean;
  profile?: WorkspaceBrandProfileDTO;
  error?: string;
}> {
  try {
    const workspace = await getActiveWorkspaceContext();
    if (!workspace) {
      return { success: false, error: "ไม่พบ Workspace ที่กำลังใช้งาน" };
    }
    const profile = await findWorkspaceBrandProfile(workspace.id, workspace.name);
    return { success: true, profile };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "ไม่สามารถโหลดข้อมูล Workspace Brand Info ได้";
    return { success: false, error: message };
  }
}

export async function saveWorkspaceBrandProfileAction(rawInput: unknown): Promise<{
  success: boolean;
  profile?: WorkspaceBrandProfileDTO;
  error?: string;
}> {
  try {
    const workspace = await getActiveWorkspaceContext();
    if (!workspace) {
      return { success: false, error: "ไม่พบ Workspace ที่กำลังใช้งาน" };
    }

    const isAdmin = await requireWorkspaceAdmin(workspace.id);
    if (!isAdmin) {
      return {
        success: false,
        error: "สิทธิ์ไม่เพียงพอ — เฉพาะ Workspace Admin เท่านั้นที่แก้ไขข้อมูลแบรนด์ได้",
      };
    }

    const parsed = saveWorkspaceBrandProfileSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "ข้อมูลแบรนด์ไม่ถูกต้อง",
      };
    }

    const saved = await upsertWorkspaceBrandProfile(
      workspace.id,
      workspace.name,
      parsed.data
    );

    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/ai-studio");
    revalidatePath("/dashboard/ai-caption");
    revalidatePath("/dashboard/multi-post");
    revalidatePath("/dashboard", "layout");

    return { success: true, profile: saved };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "ไม่สามารถบันทึกข้อมูลแบรนด์ได้";
    console.error("[BrandProfile] Save failed:", message);
    return { success: false, error: message };
  }
}
