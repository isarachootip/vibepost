"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { cookies } from "next/headers"

// Never load secrets into the workspace context: it is passed to client components.
// Code that needs a token/API key must query it explicitly on the server.
const SOCIAL_SECRET_OMIT = { accessToken: true, refreshToken: true } as const
const PROMPT_SECRET_OMIT = { apiKey: true } as const

export async function getUserWorkspaces() {
  const session = await auth()
  
  let userId = session?.user?.id
  let userRole = (session?.user as any)?.role
  
  if (!userId && session?.user?.email) {
    const dbUser = await prisma.user.findUnique({ where: { email: session.user.email } })
    if (dbUser) {
      userId = dbUser.id
      userRole = dbUser.role
    }
  }
  
  if (!userId) return []

  // Super Admin sees ALL workspaces
  if (userRole === 'ADMIN') {
    const allWorkspaces = await prisma.workspace.findMany({
      orderBy: { createdAt: 'asc' },
      include: { brandProfile: { select: { logoUrl: true } } },
    })
    return allWorkspaces.map((w) => ({
      ...w,
      logoUrl: w.brandProfile?.logoUrl ?? null,
    }))
  }

  // Regular users see only their workspaces
  const members = await prisma.workspaceMember.findMany({
    where: { userId: userId },
    include: {
      workspace: {
        include: { brandProfile: { select: { logoUrl: true } } },
      },
    },
    orderBy: { joinedAt: 'asc' }
  })

  return members.map((m) => ({
    ...m.workspace,
    logoUrl: m.workspace.brandProfile?.logoUrl ?? null,
  }))
}

export async function getActiveWorkspaceContext() {
  const session = await auth()
  
  let userId = session?.user?.id
  let userRole = (session?.user as any)?.role

  if (!userId && session?.user?.email) {
    const dbUser = await prisma.user.findUnique({ where: { email: session.user.email } })
    if (dbUser) {
      userId = dbUser.id
      userRole = dbUser.role
    }
  }
  
  if (!userId) return null

  // Check cookie for active workspace
  const cookieStore = await cookies();
  const activeId = cookieStore.get("activeWorkspaceId")?.value;

  // Super Admin can access any workspace directly by ID
  if (userRole === 'ADMIN' && activeId) {
    const workspace = await prisma.workspace.findUnique({
      where: { id: activeId },
      include: {
        socialConnections: { omit: SOCIAL_SECRET_OMIT },
        promptConfigs: { omit: PROMPT_SECRET_OMIT },
        brandProfile: true,
        _count: { select: { posts: true, mediaAssets: true, members: true } }
      }
    })
    if (workspace) return workspace
  }

  let whereClause: any = { userId: userId }
  if (activeId) {
    whereClause.workspaceId = activeId
  }

  // Fetch the active workspace or fallback to the first one
  let member = await prisma.workspaceMember.findFirst({
    where: whereClause,
    include: {
      workspace: {
        include: {
          socialConnections: { omit: SOCIAL_SECRET_OMIT },
          promptConfigs: { omit: PROMPT_SECRET_OMIT },
          brandProfile: true,
          _count: {
            select: { posts: true, mediaAssets: true, members: true }
          }
        }
      }
    }
  })

  // Fallback if the cookie ID was invalid or user lost access
  if (!member && activeId) {
    member = await prisma.workspaceMember.findFirst({
      where: { userId: userId },
      include: {
        workspace: {
          include: {
            socialConnections: { omit: SOCIAL_SECRET_OMIT },
            promptConfigs: { omit: PROMPT_SECRET_OMIT },
            brandProfile: true,
            _count: {
              select: { posts: true, mediaAssets: true, members: true }
            }
          }
        }
      }
    })
  }

  return member?.workspace || null
}

export async function createDefaultWorkspace(userId: string) {
  if (!userId) throw new Error("No user ID provided")

  const existing = await prisma.workspaceMember.findFirst({
    where: { userId: userId }
  })
  
  if (!existing) {
    const ws = await prisma.workspace.create({
      data: {
        name: "Main Workspace",
        ownerId: userId,
        members: {
          create: {
            userId: userId
          }
        }
      }
    })
    const cookieStore = await cookies();
    cookieStore.set("activeWorkspaceId", ws.id)
  }

  revalidatePath("/dashboard")
}

export async function switchActiveWorkspace(workspaceId: string) {
  const cookieStore = await cookies();
  cookieStore.set("activeWorkspaceId", workspaceId)
  revalidatePath("/dashboard")
}

export async function createNewWorkspace(name: string) {
  const session = await auth()
  
  let userId = session?.user?.id
  if (!userId && session?.user?.email) {
    const dbUser = await prisma.user.findUnique({ where: { email: session.user.email } })
    if (dbUser) userId = dbUser.id
  }
  
  if (!userId) throw new Error("Unauthorized")

  const ws = await prisma.workspace.create({
    data: {
      name: name,
      ownerId: userId,
      members: {
        create: {
          userId: userId
        }
      }
    }
  })

  const cookieStore = await cookies();
  cookieStore.set("activeWorkspaceId", ws.id)
  revalidatePath("/dashboard")
  return ws
}
