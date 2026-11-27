
"use client";

import { useState } from "react";

export type Notification = {
  id: number;
  memberId: number;
  title: string;
  message: string;
  type: "task" | "comment" | "status" | "assignment";
  createdAt: string;
  read: boolean;
};

type NotificationsPanelProps = {
  notifications: Notification[];
  onMarkAsRead: (id: number) => void;
  onMarkAllAsRead: () => void;
  onDeleteNotification: (id: number) => void;
  onClearAll: () => void;
};

export default function NotificationsPanel({
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteNotification,
  onClearAll,
}: NotificationsPanelProps) {
  const [showAll, setShowAll] = useState(false);

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const displayedNotifications = showAll
    ? notifications
    : notifications.slice(0, 5);

  const getNotificationIcon = (type: Notification["type"]) => {
    switch (type) {
      case "assignment":
        return "👤";
      case "comment":
        return "💬";
      case "status":
        return "🔄";
      case "task":
        return "📋";
      default:
        return "🔔";
    }
  };

  const getNotificationColor = (type: Notification["type"]) => {
    switch (type) {
      case "assignment":
        return "bg-purple-100 text-purple-700";
      case "comment":
        return "bg-blue-100 text-blue-700";
      case "status":
        return "bg-green-100 text-green-700";
      case "task":
        return "bg-orange-100 text-orange-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Use a fixed locale and timezone to avoid server/client
  // hydration mismatches caused by different browser settings.
  const formatNotificationDate = (dateString: string) => {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    });
  };

  return (
    <section className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-800">
              Notifications
            </h2>

            {unreadCount > 0 && (
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                {unreadCount} unread
              </span>
            )}
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Stay updated with your project and task activities.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {unreadCount > 0 && (
            <button
              onClick={onMarkAllAsRead}
              className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
            >
              Mark all as read
            </button>
          )}

          {notifications.length > 0 && (
            <button
              onClick={() => {
                if (
                  window.confirm(
                    "Are you sure you want to clear all notifications?"
                  )
                ) {
                  onClearAll();
                }
              }}
              className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-lg bg-gray-50 p-10 text-center">
          <p className="text-4xl">🔔</p>

          <p className="mt-3 font-semibold text-gray-700">
            No notifications yet
          </p>

          <p className="mt-1 text-sm text-gray-500">
            New task assignments, comments, and updates will appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {displayedNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`flex flex-wrap items-start gap-3 rounded-lg border p-4 transition ${
                  notification.read
                    ? "border-gray-200 bg-white"
                    : "border-blue-200 bg-blue-50/50"
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl ${getNotificationColor(
                    notification.type
                  )}`}
                >
                  {getNotificationIcon(notification.type)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-gray-800">
                      {notification.title}
                    </h3>

                    {!notification.read && (
                      <span className="h-2 w-2 rounded-full bg-blue-600" />
                    )}
                  </div>

                  <p className="mt-1 text-sm text-gray-600">
                    {notification.message}
                  </p>

                  <p className="mt-2 text-xs text-gray-400">
                    {formatNotificationDate(notification.createdAt)}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-4">
                    {!notification.read && (
                      <button
                        onClick={() => onMarkAsRead(notification.id)}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Mark as read
                      </button>
                    )}

                    <button
                      onClick={() =>
                        onDeleteNotification(notification.id)
                      }
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {notifications.length > 5 && (
            <div className="mt-5 text-center">
              <button
                onClick={() => setShowAll((previous) => !previous)}
                className="text-sm font-semibold text-blue-700 hover:underline"
              >
                {showAll ? "Show less" : "Show all notifications"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
