import { prisma } from "../lib/prisma.js";
import {
  createProjectSchema,
  projectParamsSchema,
  updateProjectSchema,
} from "../validators/projects/project.schema.js";

// Create a project
export const createProject = async (req, res) => {
  // 1. Validate incoming data
  const result = createProjectSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: "Invalid project data",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  const { name, description } = result.data;

  try {
    // 2. Create project and its owner membership
    const project = await prisma.project.create({
      data: {
        name,
        description,
        createdBy: {
          connect: {
            id: req.session.userId,
          },
        },
        members: {
          create: {
            user: {
              connect: {
                id: req.session.userId,
              },
            },
            role: "OWNER",
          },
        },
      },
      select: {
        id: true,
        name: true,
        description: true,
        createdById: true,
        createdAt: true,
        updatedAt: true,
        members: {
          select: {
            userId: true,
            role: true,
            joinedAt: true,
          },
        },
      },
    });

    return res.status(201).json({
      message: "Project created successfully",
      project,
    });
  } catch (error) {
    console.error("Create project error: ", error);
    return res.status(500).json({
      message: "Something went wrong while creating the project",
    });
  }
};

// Get projects belonging to the authenticated user
export const getProjects = async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      where: {
        members: {
          some: {
            userId: req.session.userId,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        description: true,
        createdById: true,
        createdAt: true,
        updatedAt: true,
        members: {
          where: {
            userId: req.session.userId,
          },
          select: {
            role: true,
            joinedAt: true,
          },
        },
      },
    });

    const formattedProjects = projects.map(({ members, ...project }) => ({
      ...project,
      membership: members[0],
    }));

    return res.status(200).json({
      projects: formattedProjects,
    });
  } catch (error) {
    console.error("Get projects error: ", error);
    return res.status(500).json({
      message: "Something went wrong while retrieving projects",
    });
  }
};

// Update a project
export const updateProject = async (req, res) => {
  const paramsResult = projectParamsSchema.safeParse(req.params);
  const bodyResult = updateProjectSchema.safeParse(req.body);

  if (!paramsResult.success || !bodyResult.success) {
    return res.status(400).json({
      message: "Invalid project data",
    });
  }

  const { projectId } = paramsResult.data;
  try {
    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: req.session.userId,
        },
      },
      select: {
        role: true,
      },
    });

    if (!membership) {
      return res.status(404).json({
        message: "Project not found or you are not a member",
      });
    }

    if (!["OWNER", "ADMIN"].includes(membership.role)) {
      return res.status(403).json({
        message: "You don't have permission to update this project",
      });
    }

    const project = await prisma.project.update({
      where: {
        id: projectId,
      },
      data: bodyResult.data,
      select: {
        id: true,
        name: true,
        description: true,
        createdById: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.status(200).json({
      message: "Project updated successfully",
      project,
    });
  } catch (error) {
    console.error("Update project error:", error);

    return res.status(500).json({
      message: "Something went wrong while updating the project",
    });
  }
};

// Delete a project
export const deleteProject = async (req, res) => {
  const paramsResult = projectParamsSchema.safeParse(req.params);

  if (!paramsResult.success) {
    return res.status(400).json({
      message: "Invalid project ID",
    });
  }

  const { projectId } = paramsResult.data;
  try {
    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: req.session.userId,
        },
      },
      select: {
        role: true,
      },
    });

    if (!membership) {
      return res.status(404).json({
        message: "Project not found or you are not a member",
      });
    }

    if (membership.role !== "OWNER") {
      return res.status(403).json({
        message: "Only the project owner can delete this project",
      });
    }

    await prisma.project.delete({
      where: {
        id: projectId,
      },
    });

    return res.status(200).json({
      message: "Project deleted successfully",
    });
  } catch (error) {
    console.error("Delete project error: ", error);
    return res.status(500).json({
      message: "Something went wrong while deleting the project",
    });
  }
};

// Get a single project
export const getProjectById = async (req, res) => {
  const paramsResult = projectParamsSchema.safeParse(req.params);

  if (!paramsResult.success) {
    return res.status(400).json({
      message: "Invalid project ID",
    });
  }

  const { projectId } = paramsResult.data;

  try {
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        members: {
          some: {
            userId: req.session.userId,
          },
        },
      },

      select: {
        id: true,
        name: true,
        description: true,
        createdById: true,
        createdAt: true,
        updatedAt: true,

        createdBy: {
          select: {
            id: true,
            name: true,
          },
        },

        members: {
          where: {
            userId: req.session.userId,
          },
          select: {
            role: true,
            joinedAt: true,
          },
        },

        _count: {
          select: {
            tasks: true,
            members: true,
          },
        },
      },
    });

    if (!project) {
      return res.status(404).json({
        message: "Project not found or you are not a member",
      });
    }

    const { members, ...projectData } = project;

    return res.status(200).json({
      project: {
        ...projectData,
        membership: members[0],
      },
    });
  } catch (error) {
    console.error("Get project error:", error);

    return res.status(500).json({
      message: "Something went wrong while retrieving the project",
    });
  }
};
