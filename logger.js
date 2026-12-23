const fs = require("fs");
const path = require("path");
const util = require("util");

const DEFAULT_LOG_DIR = path.join(__dirname, "logs");
const MAX_LOG_FILES = 10;

let initialized = false;
let logDir = DEFAULT_LOG_DIR;
let maxFiles = MAX_LOG_FILES;
let currentDate = "";

const originalLog = console.log.bind(console);
const originalWarn = console.warn.bind(console);
const originalError = console.error.bind(console);

function pad2(num) {
  return String(num).padStart(2, "0");
}

function formatLocalDate(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function formatLocalTimestamp(date = new Date()) {
  return `${formatLocalDate(date)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function ensureLogDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function cleanupOldLogs(dir = logDir, limit = maxFiles) {
  try {
    ensureLogDir(dir);
    const files = fs
      .readdirSync(dir)
      .filter((file) => file.endsWith(".log"))
      .sort();

    if (files.length <= limit) {
      return;
    }

    const toDelete = files.slice(0, files.length - limit);
    for (const file of toDelete) {
      try {
        fs.unlinkSync(path.join(dir, file));
      } catch (err) {
        originalError(`Failed to delete old log file (${file}):`, err);
      }
    }
  } catch (err) {
    originalError("Failed to clean up old log files:", err);
  }
}

function writeLog(level, args) {
  try {
    const now = new Date();
    const dateStr = formatLocalDate(now);

    if (dateStr !== currentDate) {
      currentDate = dateStr;
      ensureLogDir(logDir);
      cleanupOldLogs(logDir, maxFiles);
    }

    const message = util.format(...args);
    const line = `[${formatLocalTimestamp(now)}] [${level}] ${message}\n`;
    const filePath = path.join(logDir, `${dateStr}.log`);
    const isNewFile = !fs.existsSync(filePath);
    fs.appendFileSync(filePath, line, "utf8");

    if (isNewFile) {
      cleanupOldLogs(logDir, maxFiles);
    }
  } catch (err) {
    originalError("Failed to write log file:", err);
  }
}

function initLogger(options = {}) {
  if (initialized) {
    return;
  }

  initialized = true;
  logDir = options.logDir || DEFAULT_LOG_DIR;
  maxFiles = typeof options.maxFiles === "number" ? options.maxFiles : MAX_LOG_FILES;

  ensureLogDir(logDir);
  currentDate = formatLocalDate(new Date());
  cleanupOldLogs(logDir, maxFiles);

  console.log = (...args) => {
    originalLog(...args);
    writeLog("INFO", args);
  };

  console.warn = (...args) => {
    originalWarn(...args);
    writeLog("WARN", args);
  };

  console.error = (...args) => {
    originalError(...args);
    writeLog("ERROR", args);
  };

  process.on("uncaughtException", (err) => {
    console.error("Uncaught Exception:", err);
    process.exit(1);
  });

  process.on("unhandledRejection", (reason) => {
    console.error("Unhandled Rejection:", reason);
  });
}

module.exports = {
  initLogger,
  cleanupOldLogs,
  formatLocalDate,
  formatLocalTimestamp,
};
