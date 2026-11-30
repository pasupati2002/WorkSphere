import { Router, Request, Response, NextFunction } from "express";
import multer from "multer";
import path from "node:path";
import pool from "../config/db";
import {
  authenticateToken,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";
import {
  saveFile,
  getFile,
  deleteFile,
} from "../integrations/fileStorageService";

const router = Router();
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes: Record<string, string[]> = {
      "application/pdf": [".pdf"],
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
    };

    const extensions = allowedTypes[file.mimetype];
    const extension = path.extname(file.originalname).toLowerCase();

    if (!extensions || !extensions.includes(extension)) {
      return callback(new Error("Only PDF, PNG, and JPEG files are allowed."));
    }

    callback(null, true);
  },
});

function verifyFileSignature(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === "application/pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }

  if (mimeType === "image/png") {
    return buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );
  }

  if (mimeType === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  return false;
}

function handleUpload(req: Request, res: Response, next: NextFunction) {
  upload.single("file")(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      return res.status(status).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "File size must not exceed 10 MB."
            : "Invalid upload request.",
      });
    }

    if (error) {
      return res.status(400).json({
        success: false,
        message:
          error instanceof Error ? error.message : "Invalid uploaded file.",
      });
    }

    next();
  });
}

function safeDownloadName(filename: string): string {
  return filename
    .replace(/[\\/"\r\n]/g, "_")
    .replace(/[^\x20-\x7E]/g, "_")
    .slice(0, 180) || "attachment";
}

// Upload one attachment to a task.
router.post(
  "/tasks/:taskId",
  authenticateToken,
  handleUpload,
  async (req: Request, res: Response) => {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;
    const userId = authenticatedReq.user!.userId;
    const { taskId } = req.params;
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "Select a file to upload.",
      });
    }

    if (!verifyFileSignature(file.buffer, file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: "The file content does not match its declared file type.",
      });
    }

    let storageKey: string | null = null;
    let client;

    try {
      client = await pool.connect();
      await client.query("BEGIN");

      const taskResult = await client.query(
        `SELECT id
         FROM tasks
         WHERE id = $1 AND organization_id = $2
         FOR UPDATE`,
        [taskId, organizationId]
      );

      if (taskResult.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({
          success: false,
          message: "Task not found in your organization.",
        });
      }

      storageKey = await saveFile(file.buffer);

      const result = await client.query(
        `INSERT INTO task_attachments (
          organization_id,
          task_id,
          uploaded_by,
          original_filename,
          storage_key,
          mime_type,
          size_bytes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, task_id, uploaded_by, original_filename,
                  mime_type, size_bytes, created_at`,
        [
          organizationId,
          taskId,
          userId,
          safeDownloadName(file.originalname),
          storageKey,
          file.mimetype,
          file.size,
        ]
      );

      const attachment = result.rows[0];

      await client.query(
        `INSERT INTO task_activity (
          organization_id, task_id, actor_id, action, details
        )
        VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [
          organizationId,
          taskId,
          userId,
          "attachment_uploaded",
          JSON.stringify({ attachmentId: attachment.id }),
        ]
      );

      await client.query("COMMIT");

      return res.status(201).json({
        success: true,
        message: "Attachment uploaded successfully.",
        attachment,
      });
    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      if (storageKey) {
        await deleteFile(storageKey).catch((cleanupError) => {
          console.error("Attachment file cleanup failed:", cleanupError);
        });
      }

      console.error("Attachment upload failed:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to upload attachment.",
      });
    } finally {
      client?.release();
    }
  }
);

// List attachments for a task in the authenticated organization.
router.get(
  "/tasks/:taskId",
  authenticateToken,
  async (req: Request, res: Response) => {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;
    const { taskId } = req.params;

    try {
      const result = await pool.query(
        `SELECT a.id, a.task_id, a.uploaded_by, a.original_filename,
                a.mime_type, a.size_bytes, a.created_at
         FROM task_attachments a
         INNER JOIN tasks t
           ON t.id = a.task_id
          AND t.organization_id = a.organization_id
         WHERE a.task_id = $1 AND a.organization_id = $2
         ORDER BY a.created_at DESC`,
        [taskId, organizationId]
      );

      return res.status(200).json({
        success: true,
        attachments: result.rows,
      });
    } catch (error) {
      console.error("Attachment listing failed:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to retrieve attachments.",
      });
    }
  }
);

// Download an attachment only from the authenticated organization.
router.get(
  "/:id/download",
  authenticateToken,
  async (req: Request, res: Response) => {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;
    const { id } = req.params;

    try {
      const result = await pool.query(
        `SELECT storage_key, original_filename, mime_type
         FROM task_attachments
         WHERE id = $1 AND organization_id = $2`,
        [id, organizationId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Attachment not found.",
        });
      }

      const attachment = result.rows[0];
      const buffer = await getFile(attachment.storage_key);

      res.setHeader("Content-Type", attachment.mime_type);
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${safeDownloadName(attachment.original_filename)}"`
      );
      res.setHeader("X-Content-Type-Options", "nosniff");

      return res.status(200).send(buffer);
    } catch (error) {
      console.error("Attachment download failed:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to download attachment.",
      });
    }
  }
);

// Delete an attachment from the authenticated organization.
router.delete(
  "/:id",
  authenticateToken,
  async (req: Request, res: Response) => {
    const authenticatedReq = req as AuthenticatedRequest;
    const organizationId = authenticatedReq.user!.organizationId;
    const userId = authenticatedReq.user!.userId;
    const { id } = req.params;

    try {
      const client = await pool.connect();

      try {
        await client.query("BEGIN");

        const result = await client.query(
          `SELECT id, task_id, storage_key, uploaded_by
           FROM task_attachments
           WHERE id = $1 AND organization_id = $2
           FOR UPDATE`,
          [id, organizationId]
        );

        if (result.rows.length === 0) {
          await client.query("ROLLBACK");
          return res.status(404).json({
            success: false,
            message: "Attachment not found.",
          });
        }

        const attachment = result.rows[0];

        if (
          attachment.uploaded_by !== userId &&
          !["owner", "admin"].includes(authenticatedReq.user!.role)
        ) {
          await client.query("ROLLBACK");
          return res.status(403).json({
            success: false,
            message: "You can only delete your own attachments.",
          });
        }

        await client.query(
          `DELETE FROM task_attachments
           WHERE id = $1 AND organization_id = $2`,
          [id, organizationId]
        );

        await client.query(
          `INSERT INTO task_activity (
            organization_id, task_id, actor_id, action, details
          )
          VALUES ($1, $2, $3, $4, $5::jsonb)`,
          [
            organizationId,
            attachment.task_id,
            userId,
            "attachment_deleted",
            JSON.stringify({ attachmentId: attachment.id }),
          ]
        );

        await client.query("COMMIT");

        await deleteFile(attachment.storage_key).catch((error) => {
          console.error("Deleted attachment file cleanup failed:", error);
        });

        return res.status(200).json({
          success: true,
          message: "Attachment deleted successfully.",
        });
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      console.error("Attachment deletion failed:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to delete attachment.",
      });
    }
  }
);

export default router;