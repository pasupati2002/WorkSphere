import { Worker, Job } from "bullmq";
import redisConnection from "../config/redis";
import pool from "../config/db";
import { EMAIL_QUEUE, EmailJobData } from "../queues/emailQueue";
import { sendTransactionalEmail } from "../integrations/emailService";

export const emailWorker = new Worker<EmailJobData>(
  EMAIL_QUEUE,
  async (job: Job<EmailJobData>) => {
    const { organizationId, recipientId, taskId, taskTitle } = job.data;

    if (!organizationId || !recipientId || !taskId || !taskTitle?.trim()) {
      throw new Error("Email job contains missing or invalid fields.");
    }

    const result = await pool.query(
      `SELECT name, email
       FROM users
       WHERE organization_id = $1 AND id = $2
       LIMIT 1`,
      [organizationId, recipientId]
    );

    if (result.rowCount === 0) {
      throw new Error("Email recipient was not found in the specified organization.");
    }

    const recipient = result.rows[0];

    const safeName = String(recipient.name).replace(/[&<>"']/g, (character: string) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entities[character];
    });

    const safeTaskTitle = taskTitle.replace(/[&<>"']/g, (character: string) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entities[character];
    });

    const resultEmail = await sendTransactionalEmail({
      to: recipient.email,
      subject: `WorkSphere: You've been assigned a task`,
      html: `
        <h2>Hello ${safeName},</h2>
        <p>You have been assigned a new task in WorkSphere.</p>
        <p><strong>Task:</strong> ${safeTaskTitle}</p>
        <p>Log in to WorkSphere to view the task details.</p>
      `,
      text: `Hello ${recipient.name}, you have been assigned a new task in WorkSphere: ${taskTitle}. Log in to WorkSphere to view the task details.`,
    });

    console.log("Task assignment email accepted by Resend:", {
      jobId: job.id,
      recipientId,
      emailId: resultEmail?.id,
    });

    return { sent: true, emailId: resultEmail?.id };
  },
  {
    connection: redisConnection,
    concurrency: 3,
  }
);

emailWorker.on("completed", (job) => {
  console.log(`Email job ${job.id} completed.`);
});

emailWorker.on("failed", (job, error) => {
  console.error(
    `Email job ${job?.id ?? "unknown"} failed:`,
    error.message
  );
});

emailWorker.on("error", (error) => {
  console.error("Email worker error:", error.message);
});
