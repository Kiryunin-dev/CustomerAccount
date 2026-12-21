import { once } from 'node:events';
import { createPreviewServer } from './preview.mjs';

// Keep the server in-process so teardown doesn't depend on a shell process tree.
export default async function start({ projects }) {
  const { port, hostname } = new URL(projects[0].use.baseURL);
  const server = createPreviewServer();
  server.listen(Number(port), hostname);
  await once(server, 'listening');
  return async () => {
    server.close();
    server.closeAllConnections();
    await once(server, 'close');
  };
}
