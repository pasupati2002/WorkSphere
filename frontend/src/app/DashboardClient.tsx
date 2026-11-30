
"use client";

import { useEffect, useState } from "react";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import StatsCards from "@/components/dashboard/StatsCards";
import RecentProjects from "@/components/dashboard/RecentProjects";
import AnalyticsDashboard from "@/components/analytics/AnalyticsDashboard";

import TaskManager, {
  type Task,
} from "@/components/tasks/TaskManager";

import TeamManager, {
  type TeamMember,
} from "@/components/team/TeamManager";

import TaskCollaboration, {
  type TaskComment,
  type TaskActivity,
} from "@/components/tasks/TaskCollaboration";

import ActivityTimeline from "@/components/activity/ActivityTimeline";

import NotificationsPanel, {
  type Notification,
} from "@/components/notifications/NotificationsPanel";

import MilestoneManager, {
  type Milestone,
} from "@/components/milestones/MilestoneManager";

import SubtaskManager, {
  type Subtask,
} from "@/components/subtasks/SubtaskManager";

import WorkflowManager, {
  type WorkflowRule,
} from "@/components/workflows/WorkflowManager";

import AuditLog, {
  type AuditLogEntry,
} from "@/components/audit/AuditLog";

type Project = {
  id: number;
  name: string;
  description: string;
  progress: number | null;
  status: string;
  dueDate: string;
  team: string;
};

const initialComments: TaskComment[] = [
  {
    id: 1,
    taskId: 1,
    memberId: 3,
    message: "I have started working on the homepage design.",
    createdAt: "2026-11-24T09:30:00",
  },
  {
    id: 2,
    taskId: 1,
    memberId: 1,
    message: "Please make sure the design is mobile responsive.",
    createdAt: "2026-11-24T11:00:00",
  },
  {
    id: 3,
    taskId: 2,
    memberId: 2,
    message: "Login page development is ready to begin.",
    createdAt: "2026-11-25T10:00:00",
  },
];

const initialActivities: TaskActivity[] = [
  {
    id: 1,
    taskId: 1,
    memberId: 3,
    action: "Task created",
    details: "Design Homepage was created",
    createdAt: "2026-11-23T09:00:00",
  },
  {
    id: 2,
    taskId: 1,
    memberId: 1,
    action: "Task assigned",
    details: "Task assigned to Taylor Smith",
    createdAt: "2026-11-23T09:15:00",
  },
  {
    id: 3,
    taskId: 1,
    memberId: 3,
    action: "Status changed",
    details: "Status changed to In Progress",
    createdAt: "2026-11-24T08:30:00",
  },
  {
    id: 4,
    taskId: 2,
    memberId: 2,
    action: "Task created",
    details: "Develop Login Page was created",
    createdAt: "2026-11-24T10:00:00",
  },
];

const initialNotifications: Notification[] = [
  {
    id: 1,
    memberId: 3,
    title: "New task assigned",
    message: "You have been assigned to Design Homepage.",
    type: "assignment",
    createdAt: "2026-11-24T09:15:00",
    read: false,
  },
  {
    id: 2,
    memberId: 2,
    title: "Task update",
    message: "Develop Login Page is ready to begin.",
    type: "task",
    createdAt: "2026-11-25T10:00:00",
    read: false,
  },
];

const initialMilestones: Milestone[] = [
  {
    id: 1,
    projectId: 1,
    title: "Complete UI Design",
    description: "Finish homepage and website interface designs.",
    dueDate: "2026-12-01",
    status: "In Progress",
  },
  {
    id: 2,
    projectId: 1,
    title: "Frontend Development",
    description: "Complete the website frontend implementation.",
    dueDate: "2026-12-10",
    status: "Not Started",
  },
  {
    id: 3,
    projectId: 2,
    title: "Application Prototype",
    description: "Complete the first mobile application prototype.",
    dueDate: "2026-12-12",
    status: "Completed",
  },
];

const initialSubtasks: Subtask[] = [
  {
    id: 1,
    taskId: 1,
    title: "Create homepage wireframes",
    description: "Prepare the initial homepage layout.",
    assigneeId: 3,
    priority: "High",
    status: "Completed",
    dueDate: "2026-11-28",
  },
  {
    id: 2,
    taskId: 1,
    title: "Design desktop layout",
    description: "Create the desktop homepage design.",
    assigneeId: 3,
    priority: "High",
    status: "In Progress",
    dueDate: "2026-12-02",
  },
  {
    id: 3,
    taskId: 1,
    title: "Design mobile layout",
    description: "Prepare responsive mobile designs.",
    assigneeId: 3,
    priority: "Medium",
    status: "To Do",
    dueDate: "2026-12-05",
  },
  {
    id: 4,
    taskId: 2,
    title: "Create login form",
    description: "Build the login form interface.",
    assigneeId: 2,
    priority: "Medium",
    status: "To Do",
    dueDate: "2026-12-08",
  },
];

const initialWorkflowRules: WorkflowRule[] = [
  {
    id: 1,
    name: "Notify when a task is completed",
    trigger: "Status Changed",
    condition: "Completed",
    action: "Create Notification",
    actionValue: "A task has been completed successfully!",
    enabled: true,
  },
  {
    id: 2,
    name: "Highlight high-priority tasks",
    trigger: "Task Created",
    condition: "High",
    action: "Create Notification",
    actionValue: "A new high-priority task needs attention.",
    enabled: true,
  },
  {
    id: 3,
    name: "Assign new tasks to a team member",
    trigger: "Task Created",
    condition: "Any",
    action: "Assign Member",
    actionValue: "Jamie Lee",
    enabled: false,
  },
];

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => {
    const loadProjects = async () => {
      try {
        const response = await fetch("/api/projects", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load projects.");
        }

        const loadedProjects: Project[] = (data.projects || []).map(
          (project: {
            id: number;
            name: string;
            description: string | null;
            status: string;
            due_date: string | null;
          }) => ({
            id: project.id,
            name: project.name,
            description: project.description || "",
            progress: null,
            status:
              project.status === "active"
                ? "In Progress"
                : project.status === "completed"
                  ? "Completed"
                  : project.status === "on_hold"
                    ? "On Hold"
                    : project.status,
            dueDate: project.due_date
              ? project.due_date.slice(0, 10)
              : "",
            team: "",
          })
        );

        setProjects(loadedProjects);
      } catch (error) {
        console.error("Project loading error:", error);
      }
    };

    loadProjects();
  }, []);
  const [members, setMembers] = useState<TeamMember[]>([]);

  useEffect(() => {
    const loadMembers = async () => {
      try {
        const response = await fetch("/api/organizations/members");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load team members.");
        }

        const loadedMembers: TeamMember[] = (data.members || []).map(
          (member: {
            id: number;
            name: string;
            email: string;
            role: string;
          }) => ({
            id: member.id,
            name: member.name,
            email: member.email,
            role: member.role,
          })
        );

        setMembers(loadedMembers);
      } catch (error) {
        console.error("Failed to load team members:", error);
      }
    };

    loadMembers();
  }, []);
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    const loadTasks = async () => {
      try {
        const response = await fetch("/api/tasks", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load tasks.");
        }

        const loadedTasks: Task[] = (data.tasks || []).map(
          (task: {
            id: number;
            project_id: number;
            title: string;
            description: string | null;
            status: string;
            priority: string;
            assigned_to: number | null;
            due_date: string | null;
            version: number;
          }) => ({
            id: task.id,
            projectId: task.project_id,
            title: task.title,
            description: task.description || "",
            status:
              task.status === "todo"
                ? "To Do"
                : task.status === "in_progress"
                  ? "In Progress"
                  : task.status === "review"
                    ? "Review"
                    : task.status === "completed"
                      ? "Completed"
                      : task.status,
            priority:
              task.priority.charAt(0).toUpperCase() +
              task.priority.slice(1),
            assigneeId: task.assigned_to,
            dueDate: task.due_date
              ? String(task.due_date).slice(0, 10)
              : "",
            version: task.version,
          })
        );

        setTasks(loadedTasks);
      } catch (error) {
        console.error("Task loading error:", error);
      }
    };

    loadTasks();
  }, []);
  const [comments, setComments] = useState<TaskComment[]>(initialComments);
  const [activities, setActivities] = useState<TaskActivity[]>(initialActivities);
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications);
  const [milestones, setMilestones] = useState<Milestone[]>(initialMilestones);
  const [subtasks, setSubtasks] = useState<Subtask[]>(initialSubtasks);
  const [workflowRules, setWorkflowRules] = useState<WorkflowRule[]>(initialWorkflowRules);

  // AUDIT LOG STATE
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [viewingProject, setViewingProject] = useState<Project | null>(null);

  const [projectForm, setProjectForm] = useState({
    name: "",
    description: "",
    dueDate: "",
    team: "",
  });

  // Demonstration actor: Alex Morgan.
  // Replace with the authenticated user after login is implemented.
  const currentMemberId = members[0]?.id ?? 0;

  const getMemberName = (memberId: number) => {
    return (
      members.find((member) => member.id === memberId)?.name ??
      "Former team member"
    );
  };

  // AUDIT LOG HELPER

  const addAuditLog = (
    entityType: string,
    entityId: number,
    action: string,
    description: string
  ) => {
    const newLog: AuditLogEntry = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      actorId: currentMemberId,
      entityType,
      entityId,
      action,
      description,
      createdAt: new Date().toISOString(),
    };

    setAuditLogs((previous) => [newLog, ...previous]);
  };

  const addActivity = (
    taskId: number,
    memberId: number,
    action: string,
    details: string
  ) => {
    const newActivity: TaskActivity = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      taskId,
      memberId,
      action,
      details,
      createdAt: new Date().toISOString(),
    };

    setActivities((previous) => [newActivity, ...previous]);
  };

  const addNotification = (
    memberId: number,
    title: string,
    message: string,
    type: Notification["type"]
  ) => {
    if (!memberId) return;

    const newNotification: Notification = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      memberId,
      title,
      message,
      type,
      createdAt: new Date().toISOString(),
      read: false,
    };

    setNotifications((previous) => [newNotification, ...previous]);
  };

  // WORKFLOW EXECUTION ENGINE

  const conditionMatches = (
    condition: string,
    task: Task
  ): boolean => {
    if (condition === "Any") return true;

    if (["To Do", "In Progress", "Completed"].includes(condition)) {
      return task.status === condition;
    }

    if (["Low", "Medium", "High"].includes(condition)) {
      return task.priority === condition;
    }

    return false;
  };

  const applyWorkflowRules = (
    trigger: WorkflowRule["trigger"],
    originalTask: Task
  ): Task => {
    let updatedTask = { ...originalTask };

    const matchingRules = workflowRules.filter(
      (rule) =>
        rule.enabled &&
        rule.trigger === trigger &&
        conditionMatches(rule.condition, updatedTask)
    );

    matchingRules.forEach((rule) => {
      if (rule.action === "Create Notification") {
        const recipientId =
          updatedTask.assigneeId ?? currentMemberId;

        addNotification(
          recipientId,
          `Workflow: ${rule.name}`,
          `${rule.actionValue} (${updatedTask.title})`,
          "task"
        );

        addActivity(
          updatedTask.id,
          currentMemberId,
          "Workflow executed",
          `${rule.name}: notification created`
        );
      }

      if (rule.action === "Change Priority") {
        const newPriority = rule.actionValue;

        if (
          ["Low", "Medium", "High"].includes(newPriority) &&
          updatedTask.priority !== newPriority
        ) {
          const oldPriority = updatedTask.priority;

          updatedTask = {
            ...updatedTask,
            priority: newPriority,
          };

          addActivity(
            updatedTask.id,
            currentMemberId,
            "Workflow executed",
            `${rule.name}: priority changed from ${oldPriority} to ${newPriority}`
          );

          if (updatedTask.assigneeId) {
            addNotification(
              updatedTask.assigneeId,
              "Workflow changed task priority",
              `${updatedTask.title} priority changed to ${newPriority}.`,
              "task"
            );
          }
        }
      }

      if (rule.action === "Assign Member") {
        const requestedMember = members.find(
          (member) =>
            member.name.toLowerCase() ===
              rule.actionValue.trim().toLowerCase() ||
            String(member.id) === rule.actionValue.trim()
        );

        if (
          requestedMember &&
          updatedTask.assigneeId !== requestedMember.id
        ) {
          updatedTask = {
            ...updatedTask,
            assigneeId: requestedMember.id,
          };

          addActivity(
            updatedTask.id,
            currentMemberId,
            "Workflow executed",
            `${rule.name}: assigned to ${requestedMember.name}`
          );

          addNotification(
            requestedMember.id,
            "Task assigned by workflow",
            `${updatedTask.title} was automatically assigned to you.`,
            "assignment"
          );
        }
      }
    });

    return updatedTask;
  };

  // PROJECT FUNCTIONS

  const openAddProject = () => {
    setEditingProject(null);
    setProjectForm({
      name: "",
      description: "",
      dueDate: "",
      team: "",
    });
    setShowProjectModal(true);
  };

  const openEditProject = (project: Project) => {
    setEditingProject(project);
    setProjectForm({
      name: project.name,
      description: project.description,
      dueDate: project.dueDate,
      team: project.team,
    });
    setShowProjectModal(true);
  };

  const handleSaveProject = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!projectForm.name.trim()) return;

    const backendStatus = editingProject
      ? editingProject.status === "Completed"
        ? "completed"
        : editingProject.status === "On Hold"
          ? "on_hold"
          : "active"
      : "active";

    try {
      const response = await fetch(
        editingProject
          ? `/api/projects/${editingProject.id}`
          : "/api/projects",
        {
          method: editingProject ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: projectForm.name.trim(),
            description: projectForm.description,
            status: backendStatus,
            dueDate: projectForm.dueDate || null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save project.");
      }

      const saved = data.project;

      if (!saved) {
        throw new Error("The API did not return the saved project.");
      }

      const savedProject: Project = {
        id: saved.id,
        name: saved.name,
        description: saved.description || "",
        progress: null,
        status:
          saved.status === "active"
            ? "In Progress"
            : saved.status === "completed"
              ? "Completed"
              : saved.status === "on_hold"
                ? "On Hold"
                : saved.status,
        dueDate: saved.due_date ? String(saved.due_date).slice(0, 10) : "",
        team: "",
      };

      if (editingProject) {
        setProjects((previous) =>
          previous.map((project) =>
            project.id === editingProject.id ? savedProject : project
          )
        );

        addAuditLog(
          "Project",
          savedProject.id,
          "Project Updated",
          `Project "${savedProject.name}" was updated.`
        );
      } else {
        setProjects((previous) => [...previous, savedProject]);

        addAuditLog(
          "Project",
          savedProject.id,
          "Project Created",
          `Project "${savedProject.name}" was created.`
        );
      }

      setShowProjectModal(false);
      setEditingProject(null);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to save project.");
    }
  };
  const handleDeleteProject = async (project: Project) => {
    if (!window.confirm(`Are you sure you want to delete "${project.name}"?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete project.");
      }

      addAuditLog(
        "Project",
        project.id,
        "Project Deleted",
        `Project "${project.name}" and its related records were deleted.`
      );

      const projectTaskIds = tasks
        .filter((task) => task.projectId === project.id)
        .map((task) => task.id);

      setProjects((previous) =>
        previous.filter((item) => item.id !== project.id)
      );

      setTasks((previous) =>
        previous.filter((task) => task.projectId !== project.id)
      );

      setComments((previous) =>
        previous.filter((comment) => !projectTaskIds.includes(comment.taskId))
      );

      setActivities((previous) =>
        previous.filter((activity) => !projectTaskIds.includes(activity.taskId))
      );

      setSubtasks((previous) =>
        previous.filter((subtask) => !projectTaskIds.includes(subtask.taskId))
      );

      setMilestones((previous) =>
        previous.filter((milestone) => milestone.projectId !== project.id)
      );
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to delete project.");
    }
  };;

  // TASK FUNCTIONS

  const handleAddTask = async (taskData: Omit<Task, "id">) => {
    const automatedTask = applyWorkflowRules(
      "Task Created",
      { ...taskData, id: 0 }
    );

    const statusMap: Record<string, string> = {
      "To Do": "todo",
      "In Progress": "in_progress",
      Review: "review",
      Completed: "completed",
    };

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: automatedTask.projectId,
          title: automatedTask.title,
          description: automatedTask.description,
          status: statusMap[automatedTask.status] || "todo",
          priority: automatedTask.priority.toLowerCase(),
          assignedTo: automatedTask.assigneeId,
          dueDate: automatedTask.dueDate || null,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.task) {
        throw new Error(data.message || "Unable to create task.");
      }

      const saved = data.task;

      const newTask: Task = {
        id: saved.id,
        projectId: saved.project_id,
        title: saved.title,
        description: saved.description || "",
        status:
          saved.status === "todo"
            ? "To Do"
            : saved.status === "in_progress"
              ? "In Progress"
              : saved.status === "review"
                ? "Review"
                : saved.status === "completed"
                  ? "Completed"
                  : saved.status,
        priority:
          saved.priority.charAt(0).toUpperCase() +
          saved.priority.slice(1),
        assigneeId: saved.assigned_to,
        dueDate: saved.due_date
          ? String(saved.due_date).slice(0, 10)
          : "",
        version: saved.version,
      };

      setTasks((previous) => [...previous, newTask]);

      addAuditLog(
        "Task",
        newTask.id,
        "Task Created",
        `Task "${newTask.title}" was created.`
      );

      addActivity(
        newTask.id,
        currentMemberId,
        "Task created",
        `${newTask.title} was created`
      );

      if (newTask.assigneeId) {
        addActivity(
          newTask.id,
          currentMemberId,
          "Task assigned",
          `Task assigned to ${getMemberName(newTask.assigneeId)}`
        );

        addNotification(
          newTask.assigneeId,
          "New task assigned",
          `You have been assigned to ${newTask.title}.`,
          "assignment"
        );
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to create task.");
    }
  };
  const handleUpdateTask = async (
    id: number,
    updatedTask: Omit<Task, "id">
  ) => {
    const oldTask = tasks.find((task) => task.id === id);

    if (!oldTask) return;

    if (oldTask.version === undefined) {
      alert("Task version is missing. Please reload the dashboard and try again.");
      return;
    }

    let finalTask: Task = {
      ...updatedTask,
      id,
      version: oldTask.version,
    };

    if (oldTask.status !== updatedTask.status) {
      finalTask = applyWorkflowRules("Status Changed", finalTask);
    }

    const statusMap: Record<string, string> = {
      "To Do": "todo",
      "In Progress": "in_progress",
      Review: "review",
      Completed: "completed",
    };

    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version: oldTask.version,
          title: finalTask.title,
          description: finalTask.description,
          status: statusMap[finalTask.status] || "todo",
          priority: finalTask.priority.toLowerCase(),
          assignedTo: finalTask.assigneeId,
          dueDate: finalTask.dueDate || null,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.task) {
        if (response.status === 409) {
          throw new Error("This task was changed elsewhere. Please reload the dashboard before editing it again.");
        }

        throw new Error(data.message || "Unable to update task.");
      }

      const saved = data.task;

      finalTask = {
        id: saved.id,
        projectId: saved.project_id,
        title: saved.title,
        description: saved.description || "",
        status:
          saved.status === "todo"
            ? "To Do"
            : saved.status === "in_progress"
              ? "In Progress"
              : saved.status === "review"
                ? "Review"
                : saved.status === "completed"
                  ? "Completed"
                  : saved.status,
        priority:
          saved.priority.charAt(0).toUpperCase() +
          saved.priority.slice(1),
        assigneeId: saved.assigned_to,
        dueDate: saved.due_date
          ? String(saved.due_date).slice(0, 10)
          : "",
        version: saved.version,
      };

      setTasks((previous) =>
        previous.map((task) => task.id === id ? finalTask : task)
      );

      addAuditLog(
        "Task",
        id,
        "Task Updated",
        `Task "${finalTask.title}" was updated.`
      );

      if (oldTask.assigneeId !== finalTask.assigneeId) {
        addActivity(
          id,
          currentMemberId,
          "Task assigned",
          `Task reassigned to ${
            finalTask.assigneeId
              ? getMemberName(finalTask.assigneeId)
              : "No one"
          }`
        );

        if (finalTask.assigneeId) {
          addNotification(
            finalTask.assigneeId,
            "Task assigned to you",
            `You have been assigned to ${finalTask.title}.`,
            "assignment"
          );
        }
      }

      if (oldTask.priority !== finalTask.priority) {
        addActivity(
          id,
          currentMemberId,
          "Priority changed",
          `Priority changed from ${oldTask.priority} to ${finalTask.priority}`
        );

        if (finalTask.assigneeId) {
          addNotification(
            finalTask.assigneeId,
            "Task priority updated",
            `${finalTask.title} priority changed to ${finalTask.priority}.`,
            "task"
          );
        }
      }

      if (oldTask.title !== finalTask.title) {
        addActivity(
          id,
          currentMemberId,
          "Task updated",
          `Task title changed to ${finalTask.title}`
        );
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to update task.");
    }
  };
  const handleUpdateTaskStatus = async (id: number, status: string) => {
    const task = tasks.find((item) => item.id === id);

    if (!task || task.status === status) return;

    if (task.version === undefined) {
      alert("Task version is missing. Please reload the dashboard and try again.");
      return;
    }

    let updatedTask: Task = {
      ...task,
      status,
    };

    updatedTask = applyWorkflowRules("Status Changed", updatedTask);

    const statusMap: Record<string, string> = {
      "To Do": "todo",
      "In Progress": "in_progress",
      Review: "review",
      Completed: "completed",
    };

    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version: task.version,
          title: updatedTask.title,
          description: updatedTask.description,
          status: statusMap[updatedTask.status] || "todo",
          priority: updatedTask.priority.toLowerCase(),
          assignedTo: updatedTask.assigneeId,
          dueDate: updatedTask.dueDate || null,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.task) {
        if (response.status === 409) {
          throw new Error("This task was changed elsewhere. Please reload the dashboard.");
        }

        throw new Error(data.message || "Unable to update task status.");
      }

      const saved = data.task;

      const savedTask: Task = {
        id: saved.id,
        projectId: saved.project_id,
        title: saved.title,
        description: saved.description || "",
        status:
          saved.status === "todo"
            ? "To Do"
            : saved.status === "in_progress"
              ? "In Progress"
              : saved.status === "review"
                ? "Review"
                : saved.status === "completed"
                  ? "Completed"
                  : saved.status,
        priority:
          saved.priority.charAt(0).toUpperCase() +
          saved.priority.slice(1),
        assigneeId: saved.assigned_to,
        dueDate: saved.due_date
          ? String(saved.due_date).slice(0, 10)
          : "",
        version: saved.version,
      };

      setTasks((previous) =>
        previous.map((item) => item.id === id ? savedTask : item)
      );

      addAuditLog(
        "Task",
        id,
        "Task Status Changed",
        `"${task.title}" status changed from ${task.status} to ${savedTask.status}.`
      );

      addActivity(
        id,
        currentMemberId,
        "Status changed",
        `Status changed from ${task.status} to ${savedTask.status}`
      );

      if (savedTask.assigneeId) {
        addNotification(
          savedTask.assigneeId,
          "Task status updated",
          `${savedTask.title} status changed to ${savedTask.status}.`,
          "status"
        );
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to update task status.");
    }
  };
  const handleDeleteTask = async (id: number) => {
    const task = tasks.find((item) => item.id === id);

    if (
      !task ||
      !window.confirm(`Are you sure you want to delete "${task.title}"?`)
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete task.");
      }

      addAuditLog(
        "Task",
        id,
        "Task Deleted",
        `Task "${task.title}" and its related records were deleted.`
      );

      setTasks((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setComments((previous) =>
        previous.filter((comment) => comment.taskId !== id)
      );

      setActivities((previous) =>
        previous.filter((activity) => activity.taskId !== id)
      );

      setSubtasks((previous) =>
        previous.filter((subtask) => subtask.taskId !== id)
      );
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to delete task.");
    }
  };
  // TEAM MEMBER FUNCTIONS

  const handleAddMember = async (
    memberData: Omit<TeamMember, "id"> & { password: string }
  ) => {
    try {
      const profileResponse = await fetch("/api/auth/me");
      const profileData = await profileResponse.json();

      if (!profileResponse.ok || !profileData.success || !profileData.user) {
        throw new Error(profileData.message || "Unable to verify your account.");
      }

      const registrationResponse = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: profileData.user.organization_id,
          name: memberData.name,
          email: memberData.email,
          password: memberData.password,
        }),
      });

      const registrationData = await registrationResponse.json();

      if (!registrationResponse.ok || !registrationData.success || !registrationData.user) {
        throw new Error(registrationData.message || "Unable to register team member.");
      }

      const newMember: TeamMember = {
        id: registrationData.user.id,
        name: registrationData.user.name,
        email: registrationData.user.email,
        role: registrationData.user.role,
      };

      setMembers((previous) => [...previous, newMember]);

      addAuditLog(
        "Team Member",
        newMember.id,
        "Team Member Added",
        `${newMember.name} was added to the team.`
      );

      alert("Team member registered successfully.");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to add team member.");
    }
  };

  const handleUpdateMember = (
    id: number,
    memberData: Omit<TeamMember, "id">
  ) => {
    setMembers((previous) =>
      previous.map((member) =>
        member.id === id ? { ...memberData, id } : member
      )
    );

    addAuditLog(
      "Team Member",
      id,
      "Team Member Updated",
      `${memberData.name}'s team profile was updated.`
    );
  };

  const handleDeleteMember = (id: number) => {
    const member = members.find((item) => item.id === id);

    if (
      !member ||
      !window.confirm(`Are you sure you want to remove ${member.name}?`)
    ) {
      return;
    }

    addAuditLog(
      "Team Member",
      id,
      "Team Member Removed",
      `${member.name} was removed from the team.`
    );

    setMembers((previous) =>
      previous.filter((item) => item.id !== id)
    );

    setTasks((previous) =>
      previous.map((task) =>
        task.assigneeId === id
          ? { ...task, assigneeId: null }
          : task
      )
    );

    setSubtasks((previous) =>
      previous.map((subtask) =>
        subtask.assigneeId === id
          ? { ...subtask, assigneeId: null }
          : subtask
      )
    );
  };

  // COMMENT FUNCTIONS

  const handleAddComment = (
    commentData: Omit<TaskComment, "id" | "createdAt">
  ) => {
    const newComment: TaskComment = {
      ...commentData,
      id: Date.now(),
      createdAt: new Date().toISOString(),
    };

    setComments((previous) => [...previous, newComment]);

    const task = tasks.find(
      (item) => item.id === commentData.taskId
    );

    const commenterName = getMemberName(commentData.memberId);

    addActivity(
      commentData.taskId,
      commentData.memberId,
      "Comment added",
      `${commenterName}: ${commentData.message.slice(0, 100)}`
    );

    addAuditLog(
      "Task",
      commentData.taskId,
      "Comment Added",
      `${commenterName} commented on "${task?.title ?? "a task"}".`
    );

    if (
      task?.assigneeId &&
      task.assigneeId !== commentData.memberId
    ) {
      addNotification(
        task.assigneeId,
        "New task comment",
        `${commenterName} commented on ${task.title}.`,
        "comment"
      );
    }
  };

  // NOTIFICATION FUNCTIONS

  const handleMarkAsRead = (id: number) => {
    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  const handleMarkAllAsRead = () => {
    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        read: true,
      }))
    );
  };

  const handleDeleteNotification = (id: number) => {
    setNotifications((previous) =>
      previous.filter((notification) => notification.id !== id)
    );
  };

  const handleClearAllNotifications = () => {
    setNotifications([]);
  };

  // MILESTONE FUNCTIONS

  const handleAddMilestone = (milestoneData: Omit<Milestone, "id">) => {
    const newMilestone: Milestone = {
      ...milestoneData,
      id: Date.now(),
    };

    setMilestones((previous) => [...previous, newMilestone]);

    addAuditLog(
      "Milestone",
      newMilestone.id,
      "Milestone Created",
      `Milestone "${newMilestone.title}" was created.`
    );
  };

  const handleUpdateMilestone = (
    id: number,
    milestoneData: Omit<Milestone, "id">
  ) => {
    setMilestones((previous) =>
      previous.map((milestone) =>
        milestone.id === id
          ? { ...milestoneData, id }
          : milestone
      )
    );

    addAuditLog(
      "Milestone",
      id,
      "Milestone Updated",
      `Milestone "${milestoneData.title}" was updated.`
    );
  };

  const handleDeleteMilestone = (id: number) => {
    const milestone = milestones.find((item) => item.id === id);

    if (
      !milestone ||
      !window.confirm(
        `Are you sure you want to delete "${milestone.title}"?`
      )
    ) {
      return;
    }

    addAuditLog(
      "Milestone",
      id,
      "Milestone Deleted",
      `Milestone "${milestone.title}" was deleted.`
    );

    setMilestones((previous) =>
      previous.filter((item) => item.id !== id)
    );
  };

  // SUBTASK FUNCTIONS

  const handleAddSubtask = (subtaskData: Omit<Subtask, "id">) => {
    const newSubtask: Subtask = {
      ...subtaskData,
      id: Date.now(),
    };

    setSubtasks((previous) => [...previous, newSubtask]);

    const parentTask = tasks.find(
      (task) => task.id === newSubtask.taskId
    );

    addAuditLog(
      "Subtask",
      newSubtask.id,
      "Subtask Created",
      `Subtask "${newSubtask.title}" was created.`
    );

    addActivity(
      newSubtask.taskId,
      currentMemberId,
      "Subtask created",
      `${newSubtask.title} was added to ${parentTask?.title ?? "a task"}`
    );

    if (newSubtask.assigneeId) {
      addNotification(
        newSubtask.assigneeId,
        "New subtask assigned",
        `You have been assigned to ${newSubtask.title}.`,
        "assignment"
      );
    }
  };

  const handleUpdateSubtask = (
    id: number,
    subtaskData: Omit<Subtask, "id">
  ) => {
    const oldSubtask = subtasks.find(
      (subtask) => subtask.id === id
    );

    if (!oldSubtask) return;

    setSubtasks((previous) =>
      previous.map((subtask) =>
        subtask.id === id ? { ...subtaskData, id } : subtask
      )
    );

    addAuditLog(
      "Subtask",
      id,
      "Subtask Updated",
      `Subtask "${subtaskData.title}" was updated.`
    );

    if (oldSubtask.status !== subtaskData.status) {
      addActivity(
        subtaskData.taskId,
        currentMemberId,
        "Subtask status changed",
        `${subtaskData.title} changed from ${oldSubtask.status} to ${subtaskData.status}`
      );

      if (subtaskData.assigneeId) {
        addNotification(
          subtaskData.assigneeId,
          "Subtask status updated",
          `${subtaskData.title} status changed to ${subtaskData.status}.`,
          "status"
        );
      }
    }

    if (oldSubtask.assigneeId !== subtaskData.assigneeId) {
      if (subtaskData.assigneeId) {
        addNotification(
          subtaskData.assigneeId,
          "Subtask assigned to you",
          `You have been assigned to ${subtaskData.title}.`,
          "assignment"
        );
      }

      addActivity(
        subtaskData.taskId,
        currentMemberId,
        "Subtask reassigned",
        `${subtaskData.title} assignment was updated`
      );
    }
  };

  const handleDeleteSubtask = (id: number) => {
    const subtask = subtasks.find(
      (item) => item.id === id
    );

    if (!subtask) return;

    addAuditLog(
      "Subtask",
      id,
      "Subtask Deleted",
      `Subtask "${subtask.title}" was deleted.`
    );

    setSubtasks((previous) =>
      previous.filter((item) => item.id !== id)
    );

    addActivity(
      subtask.taskId,
      currentMemberId,
      "Subtask deleted",
      `${subtask.title} was deleted`
    );
  };

  // WORKFLOW MANAGEMENT FUNCTIONS

  const handleAddWorkflow = (
    ruleData: Omit<WorkflowRule, "id">
  ) => {
    const newRule: WorkflowRule = {
      ...ruleData,
      id: Date.now(),
    };

    setWorkflowRules((previous) => [...previous, newRule]);

    addAuditLog(
      "Workflow",
      newRule.id,
      "Workflow Created",
      `Workflow rule "${newRule.name}" was created.`
    );
  };

  const handleUpdateWorkflow = (
    id: number,
    ruleData: Omit<WorkflowRule, "id">
  ) => {
    setWorkflowRules((previous) =>
      previous.map((rule) =>
        rule.id === id ? { ...ruleData, id } : rule
      )
    );

    addAuditLog(
      "Workflow",
      id,
      "Workflow Updated",
      `Workflow rule "${ruleData.name}" was updated.`
    );
  };

  const handleDeleteWorkflow = (id: number) => {
    const rule = workflowRules.find((item) => item.id === id);

    if (!rule) return;

    addAuditLog(
      "Workflow",
      id,
      "Workflow Deleted",
      `Workflow rule "${rule.name}" was deleted.`
    );

    setWorkflowRules((previous) =>
      previous.filter((item) => item.id !== id)
    );
  };

  const handleToggleWorkflow = (id: number) => {
    const rule = workflowRules.find((item) => item.id === id);

    if (!rule) return;

    const newEnabledState = !rule.enabled;

    setWorkflowRules((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, enabled: newEnabledState }
          : item
      )
    );

    addAuditLog(
      "Workflow",
      id,
      newEnabledState ? "Workflow Enabled" : "Workflow Disabled",
      `Workflow rule "${rule.name}" was ${
        newEnabledState ? "enabled" : "disabled"
      }.`
    );
  };

  // DASHBOARD STATISTICS

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const activeTasks = tasks.filter(
    (task) => task.status !== "Completed"
  ).length;

  const unreadNotifications = notifications.filter(
    (notification) => !notification.read
  ).length;

  const completedMilestones = milestones.filter(
    (milestone) => milestone.status === "Completed"
  ).length;

  const stats = [
    {
      title: "Total Projects",
      value: String(projects.length),
      change: "+",
      description: "Projects in your workspace",
      icon: "📁",
    },
    {
      title: "Active Tasks",
      value: String(activeTasks),
      change: "+",
      description: "Tasks still in progress",
      icon: "📋",
    },
    {
      title: "Completed Tasks",
      value: String(completedTasks),
      change: "+",
      description: "Tasks successfully completed",
      icon: "✅",
    },
    {
      title: "Team Members",
      value: String(members.length),
      change: "+",
      description: "Members in your team",
      icon: "👥",
    },
  ];

  return (
    <main className="min-h-screen bg-gray-50">
      <DashboardHeader onNewProject={openAddProject} />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Welcome to your WorkSphere workspace.
            </p>
          </div>

          <button
            onClick={openAddProject}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            + Create Project
          </button>
        </div>

        <StatsCards stats={stats} />

        {/* ANALYTICS DASHBOARD */}

        <AnalyticsDashboard
          projects={projects}
          tasks={tasks}
          members={members}
        />

        <RecentProjects
          projects={projects}
          onView={setViewingProject}
          onEdit={openEditProject}
          onDelete={handleDeleteProject}
        />

        <MilestoneManager
          projects={projects.map((project) => ({
            id: project.id,
            name: project.name,
          }))}
          milestones={milestones}
          onAddMilestone={handleAddMilestone}
          onUpdateMilestone={handleUpdateMilestone}
          onDeleteMilestone={handleDeleteMilestone}
        />

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="text-lg font-bold text-gray-800">
            Milestone Overview
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {completedMilestones} of {milestones.length} milestones completed.
          </p>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-green-500 transition-all"
              style={{
                width: `${
                  milestones.length
                    ? (completedMilestones / milestones.length) * 100
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <TaskManager
          projects={projects.map((project) => ({
            id: project.id,
            name: project.name,
          }))}
          members={members}
          tasks={tasks}
          onAddTask={handleAddTask}
          onUpdateTask={handleUpdateTask}
          onUpdateStatus={handleUpdateTaskStatus}
          onDeleteTask={handleDeleteTask}
        />

        <SubtaskManager
          tasks={tasks.map((task) => ({
            id: task.id,
            title: task.title,
          }))}
          members={members.map((member) => ({
            id: member.id,
            name: member.name,
          }))}
          subtasks={subtasks}
          onAddSubtask={handleAddSubtask}
          onUpdateSubtask={handleUpdateSubtask}
          onDeleteSubtask={handleDeleteSubtask}
        />

        <WorkflowManager
          rules={workflowRules}
          onAddRule={handleAddWorkflow}
          onUpdateRule={handleUpdateWorkflow}
          onDeleteRule={handleDeleteWorkflow}
          onToggleRule={handleToggleWorkflow}
        />

        <TeamManager
          members={members}
          onAddMember={handleAddMember}
          onUpdateMember={handleUpdateMember}
          onDeleteMember={handleDeleteMember}
        />

        <TaskCollaboration
          tasks={tasks}
          members={members}
          comments={comments}
          activities={activities}
          onAddComment={handleAddComment}
        />

        {/* CENTRALIZED ACTIVITY TIMELINE */}

        <ActivityTimeline
          activities={activities}
          getMemberName={getMemberName}
        />

        {/* AUDIT LOG */}

        <AuditLog
          logs={auditLogs}
          getActorName={getMemberName}
        />

        <NotificationsPanel
          notifications={notifications}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
          onDeleteNotification={handleDeleteNotification}
          onClearAll={handleClearAllNotifications}
        />

        {unreadNotifications > 0 && (
          <p className="text-center text-sm text-gray-500">
            You have {unreadNotifications} unread notification
            {unreadNotifications === 1 ? "" : "s"}.
          </p>
        )}
      </div>

      {/* CREATE / EDIT PROJECT MODAL */}

      {showProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-5 text-xl font-bold text-gray-900">
              {editingProject ? "Edit Project" : "Create Project"}
            </h2>

            <form onSubmit={handleSaveProject} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Project Name
                </label>

                <input
                  type="text"
                  required
                  value={projectForm.name}
                  onChange={(event) =>
                    setProjectForm({
                      ...projectForm,
                      name: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
                  placeholder="Enter project name"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Description
                </label>

                <textarea
                  value={projectForm.description}
                  onChange={(event) =>
                    setProjectForm({
                      ...projectForm,
                      description: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
                  rows={3}
                  placeholder="Describe the project"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Due Date
                </label>

                <input
                  type="date"
                  value={projectForm.dueDate}
                  onChange={(event) =>
                    setProjectForm({
                      ...projectForm,
                      dueDate: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Team
                </label>

                <input
                  type="text"
                  value={projectForm.team}
                  onChange={(event) =>
                    setProjectForm({
                      ...projectForm,
                      team: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-blue-500"
                  placeholder="e.g. Development Team"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowProjectModal(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  {editingProject ? "Save Changes" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW PROJECT MODAL */}

      {viewingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-gray-900">
              {viewingProject.name}
            </h2>

            <p className="mt-3 text-sm text-gray-600">
              {viewingProject.description}
            </p>

            <div className="mt-5 space-y-3 text-sm text-gray-700">
              <p>
                <strong>Status:</strong> {viewingProject.status}
              </p>

              <p>
                <strong>Team:</strong> {viewingProject.team || "Not set"}
              </p>

              <p>
                <strong>Due Date:</strong>{" "}
                {viewingProject.dueDate || "Not set"}
              </p>

              <p>
                <strong>Progress:</strong> {viewingProject.progress}%
              </p>
            </div>

            <div className="mt-6 h-2 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{ width: `${viewingProject.progress}%` }}
              />
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setViewingProject(null)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
