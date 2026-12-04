import { connect, createServer } from 'node:net';

export async function startTcpBridge(options) {
  const { listenHost, listenPort, targetHost, targetPort } = options;
  const sockets = new Set();

  const server = createServer((clientSocket) => {
    sockets.add(clientSocket);
    clientSocket.once('close', () => sockets.delete(clientSocket));

    const upstreamSocket = connect({ host: targetHost, port: targetPort });
    sockets.add(upstreamSocket);
    upstreamSocket.once('close', () => sockets.delete(upstreamSocket));

    const destroyBoth = () => {
      if (!clientSocket.destroyed) clientSocket.destroy();
      if (!upstreamSocket.destroyed) upstreamSocket.destroy();
    };

    clientSocket.on('error', destroyBoth);
    upstreamSocket.on('error', destroyBoth);
    clientSocket.pipe(upstreamSocket);
    upstreamSocket.pipe(clientSocket);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(listenPort, listenHost, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const address = server.address();
  const actualPort = address !== null && typeof address === 'object' ? address.port : listenPort;
  let closed = false;

  return {
    port: actualPort,
    async close() {
      if (closed) return;
      closed = true;
      for (const socket of sockets) {
        if (!socket.destroyed) socket.destroy();
      }
      sockets.clear();
      await new Promise((resolve) => server.close(() => resolve()));
    },
  };
}

export async function startBridges(specs) {
  const bridges = [];
  try {
    for (const spec of specs) {
      bridges.push(await startTcpBridge(spec));
    }
  } catch (error) {
    await Promise.all(bridges.map((bridge) => bridge.close().catch(() => undefined)));
    throw error;
  }
  return {
    bridges,
    async close() {
      await Promise.all([...bridges].reverse().map((bridge) => bridge.close().catch(() => undefined)));
    },
  };
}
