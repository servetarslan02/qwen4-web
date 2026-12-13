import os from "node:os";
import path from "node:path";

const USER_HOME = process.env.USERPROFILE || process.env.HOME || os.homedir();
export const JARVIS_ROOT = path.resolve(
  process.env.JARVIS_ROOT || path.join(USER_HOME, ".gemini", "antigravity", "scratch", "Jarvis-Qwen4")
);
export const JARVIS_SCRATCH_DIR = path.resolve(
  process.env.JARVIS_SCRATCH_DIR || path.dirname(JARVIS_ROOT)
);
export const JARVIS_LOG_DIR = path.resolve(process.env.JARVIS_LOG_DIR || path.join(JARVIS_ROOT, "logs"));
export const JARVIS_SESSION_DB = path.resolve(
  process.env.JARVIS_SESSION_DB || path.join(JARVIS_ROOT, "sohbet", "session.db")
);
export const JARVIS_MEMORY_DB = path.resolve(
  process.env.JARVIS_MEMORY_DB || path.join(JARVIS_ROOT, "Jarvis-Memory", "veri", "jarvis-memory.db")
);
export const JARVIS_MEMORY_BACKUPS_DIR = path.resolve(
  process.env.JARVIS_MEMORY_BACKUPS_DIR || path.join(path.dirname(JARVIS_MEMORY_DB), "yedekler")
);
export const LLAMA_URL = (process.env.LLAMA_URL || "http://127.0.0.1:18081").replace(/\/$/, "");
