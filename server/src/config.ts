import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_BASE_CODE_DIR = resolve(__dirname, '../../..');
const DEFAULT_PORT = 3001;

export interface ServerConfig {
  baseCodeDir: string;
  port: number;
}

export function getServerConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const baseCodeDir = env.BASE_CODE_DIR
    ? resolve(env.BASE_CODE_DIR)
    : DEFAULT_BASE_CODE_DIR;

  const rawPort = env.PORT;
  const parsedPort = rawPort !== undefined ? Number(rawPort) : DEFAULT_PORT;
  const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : DEFAULT_PORT;

  return { baseCodeDir, port };
}
