import type { Server } from "socket.io";

export type WorkSphereRealtimeEvent =
  | "task:created"
  | "task:updated"
  | "task:deleted"
  | "notification:created";

export function emitToOrganization(
  io: Server,
  organizationId: string,
  event: WorkSphereRealtimeEvent,
  payload: Record<string, unknown>
): void {
  if (!organizationId) {
    throw new Error("Organization ID is required for real-time events.");
  }

  io.to(`organization:${organizationId}`).emit(event, payload);
}

export function emitToUser(
  io: Server,
  userId: string,
  event: WorkSphereRealtimeEvent,
  payload: Record<string, unknown>
): void {
  if (!userId) {
    throw new Error("User ID is required for real-time events.");
  }

  io.to(`user:${userId}`).emit(event, payload);
}
