
"use client";

import { useState, type FormEvent } from "react";
import type { Task } from "@/components/tasks/TaskManager";
import type { TeamMember } from "@/components/team/TeamManager";

export type TaskComment = {
  id: number;
  taskId: number;
  memberId: number;
  message: string;
  createdAt: string;
};

export type TaskActivity = {
  id: number;
  taskId: number;
  memberId: number;
  action: string;
  details: string;
  createdAt: string;
};

type TaskCollaborationProps = {
  tasks: Task[];
  members: TeamMember[];
  comments: TaskComment[];
  activities: TaskActivity[];
  onAddComment: (
    comment: Omit<TaskComment, "id" | "createdAt">
  ) => void;
};

export default function TaskCollaboration({
  tasks,
  members,
  comments,
  activities,
  onAddComment,
}: TaskCollaborationProps) {
  const [selectedTaskId, setSelectedTaskId] = useState(
    tasks.length > 0 ? String(tasks[0].id) : ""
  );

  const [selectedMemberId, setSelectedMemberId] = useState(
    members.length > 0 ? String(members[0].id) : ""
  );

  const [message, setMessage] = useState("");

  const selectedTask = tasks.find(
    (task) => task.id === Number(selectedTaskId)
  );

  const taskComments = comments
    .filter((comment) => comment.taskId === Number(selectedTaskId))
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() -
        new Date(b.createdAt).getTime()
    );

  const taskActivities = activities
    .filter((activity) => activity.taskId === Number(selectedTaskId))
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

  function getMemberName(memberId: number) {
    return (
      members.find((member) => member.id === memberId)?.name ??
      "Former team member"
    );
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!message.trim() || !selectedTaskId || !selectedMemberId) {
      return;
    }

    onAddComment({
      taskId: Number(selectedTaskId),
      memberId: Number(selectedMemberId),
      message: message.trim(),
    });

    setMessage("");
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">
          Task Discussion & Activity
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Discuss tasks and follow changes made by your team.
        </p>
      </div>

      {/* TASK SELECTOR */}
      <div className="mt-6">
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Select a Task
        </label>

        <select
          value={selectedTaskId}
          onChange={(event) => setSelectedTaskId(event.target.value)}
          className="w-full rounded-lg border border-gray-300 px-4 py-2"
        >
          {tasks.length === 0 ? (
            <option value="">No tasks available</option>
          ) : (
            tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))
          )}
        </select>
      </div>

      {selectedTask ? (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* COMMENTS */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Comments
            </h3>

            <div className="mt-4 max-h-80 space-y-4 overflow-y-auto rounded-lg bg-gray-50 p-4">
              {taskComments.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  No comments yet. Start the discussion.
                </p>
              ) : (
                taskComments.map((comment) => (
                  <div
                    key={comment.id}
                    className="rounded-lg border border-gray-200 bg-white p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-gray-900">
                        {getMemberName(comment.memberId)}
                      </p>
                      <span className="text-xs text-gray-500">
                        {formatDate(comment.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                      {comment.message}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* ADD COMMENT FORM */}
            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Comment as
                </label>

                <select
                  value={selectedMemberId}
                  onChange={(event) =>
                    setSelectedMemberId(event.target.value)
                  }
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-2"
                >
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Write a comment
                </label>

                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows={3}
                  required
                  maxLength={1000}
                  placeholder="Share an update or ask a question..."
                  className="w-full rounded-lg border border-gray-300 px-4 py-2"
                />
                <p className="mt-1 text-right text-xs text-gray-400">
                  {message.length}/1000
                </p>
              </div>

              <button
                type="submit"
                disabled={
                  !message.trim() ||
                  members.length === 0 ||
                  !selectedTaskId
                }
                className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Post Comment
              </button>
            </form>
          </div>

          {/* ACTIVITY HISTORY */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Activity History
            </h3>

            <div className="mt-4 max-h-[500px] overflow-y-auto rounded-lg bg-gray-50 p-4">
              {taskActivities.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  No activity recorded for this task yet.
                </p>
              ) : (
                <div className="space-y-5">
                  {taskActivities.map((activity) => (
                    <div
                      key={activity.id}
                      className="relative border-l-2 border-blue-200 pb-2 pl-5"
                    >
                      <div className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-blue-500" />

                      <p className="font-medium text-gray-900">
                        {activity.action}
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        {activity.details}
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        {getMemberName(activity.memberId)} ·{" "}
                        {formatDate(activity.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-6 rounded-lg bg-gray-50 p-8 text-center text-sm text-gray-500">
          Create a task to start using comments and activity history.
        </p>
      )}
    </section>
  );
}
