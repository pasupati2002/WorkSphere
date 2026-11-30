import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "http";
import type { AddressInfo } from "net";
import type { Server as HttpServer } from "http";
import type { Server as SocketServer } from "socket.io";
import {
  io as createSocketClient,
  type Socket,
} from "socket.io-client";
import app from "../src/app";
import pool from "../src/config/db";
import { initializeSocket } from "../src/socket";
import { emitToOrganization } from "../src/realtime";
import { createTestToken } from "./helpers/auth";

const organizationA = "e3ecee4b-ff71-44f0-8d5c-6a0213932822";
const organizationB = "04e9c0a8-afd3-48d8-a352-044acea0c9d5";

describe("WorkSphere Socket.IO Security", () => {
  let httpServer: HttpServer;
  let socketServer: SocketServer;
  let serverUrl: string;
  let tokenA: string;
  let tokenB: string;
  const clients: Socket[] = [];

  before(async () => {
    tokenA = await createTestToken({
      userId: "38dc76a7-5773-4063-b986-d5e63b127d4d",
      organizationId: organizationA,
      role: "owner",
    });

    tokenB = await createTestToken({
      userId: "f0c12651-b60b-4846-9c6f-53b2c59c2425",
      organizationId: organizationB,
      role: "member",
    });

    httpServer = createServer(app);
    socketServer = initializeSocket(httpServer);

    await new Promise<void>((resolve) => {
      httpServer.listen(0, "127.0.0.1", resolve);
    });

    const address = httpServer.address() as AddressInfo;
    serverUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    for (const client of clients) {
      client.disconnect();
    }

    await new Promise<void>((resolve) => {
      socketServer.close(() => resolve());
    });
  });

  it("rejects a connection without an authentication token", async () => {
    const client = createSocketClient(serverUrl, {
      transports: ["websocket"],
      reconnection: false,
      timeout: 5000,
    });

    clients.push(client);

    const error = await new Promise<Error>((resolve, reject) => {
      client.once("connect_error", resolve);
      client.once("connect", () => reject(new Error("Unauthenticated connection was accepted.")));
    });

    assert.match(error.message, /Authentication token is required/);
  });

  it("accepts a valid database-backed session", async () => {
    const client = createSocketClient(serverUrl, {
      auth: { token: tokenA },
      transports: ["websocket"],
      reconnection: false,
      timeout: 5000,
    });

    clients.push(client);

    await new Promise<void>((resolve, reject) => {
      client.once("connect", resolve);
      client.once("connect_error", reject);
    });

    assert.equal(client.connected, true);
  });

  it("does not deliver Organization A events to Organization B", async () => {
    const clientA = createSocketClient(serverUrl, {
      auth: { token: tokenA },
      transports: ["websocket"],
      reconnection: false,
      timeout: 5000,
    });

    const clientB = createSocketClient(serverUrl, {
      auth: { token: tokenB },
      transports: ["websocket"],
      reconnection: false,
      timeout: 5000,
    });

    clients.push(clientA, clientB);

    await Promise.all(
      [clientA, clientB].map(
        (client) =>
          new Promise<void>((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
          })
      )
    );

    let organizationBReceivedEvent = false;

    clientB.on("task:created", () => {
      organizationBReceivedEvent = true;
    });

    const receivedByA = new Promise<Record<string, unknown>>((resolve) => {
      clientA.once("task:created", resolve);
    });

    emitToOrganization(socketServer, organizationA, "task:created", {
      taskId: "socket-isolation-test",
    });

    const payload = await receivedByA;

    await new Promise((resolve) => setTimeout(resolve, 150));

    assert.equal(payload.taskId, "socket-isolation-test");
    assert.equal(organizationBReceivedEvent, false);
  });
});
