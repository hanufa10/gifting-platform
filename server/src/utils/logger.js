const fmt = (level, msg, meta) =>
  JSON.stringify({ t: new Date().toISOString(), level, msg, ...(meta ? { meta } : {}) });

export const logger = {
  info: (msg, meta) => console.log(fmt('info', msg, meta)),
  warn: (msg, meta) => console.warn(fmt('warn', msg, meta)),
  error: (msg, meta) => console.error(fmt('error', msg, meta)),
};
