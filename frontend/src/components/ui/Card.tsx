
import React from "react";

type CardProps = {
  children: React.ReactNode;
  title?: string;
  description?: string;
  className?: string;
};

export default function Card({
  children,
  title,
  description,
  className = "",
}: CardProps) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}
    >
      {(title || description) && (
        <div className="mb-4">
          {title && (
            <h3 className="text-lg font-semibold text-slate-900">
              {title}
            </h3>
          )}

          {description && (
            <p className="mt-1 text-sm text-slate-500">
              {description}
            </p>
          )}
        </div>
      )}

      {children}
    </div>
  );
}
