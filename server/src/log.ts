// One JSON line per event: easy to read with jq, and what Docker and most hosts collect.
// Never log passwords, tokens, cookies or student information.
export type Level = 'debug' | 'info' | 'warn' | 'error' | 'silent';
type Data = Record<string, unknown>;
export interface Log {
  debug(msg: string, data?: Data): void;
  info(msg: string, data?: Data): void;
  warn(msg: string, data?: Data): void;
  error(msg: string, data?: Data): void;
}

const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

export function createLog(level: Level = 'info', write: (line: string, level: Level) => void = defaultWrite): Log {
  const at = (l: Exclude<Level, 'silent'>) => (msg: string, data: Data = {}) => {
    if (ORDER[l] < ORDER[level]) return;
    const err = data['err'] instanceof Error ? { err: { name: data['err'].name, message: data['err'].message, stack: data['err'].stack } } : {};
    write(JSON.stringify({ time: new Date().toISOString(), level: l, msg, ...data, ...err }), l);
  };
  return { debug: at('debug'), info: at('info'), warn: at('warn'), error: at('error') };
}

function defaultWrite(line: string, level: Level) {
  (level === 'warn' || level === 'error' ? process.stderr : process.stdout).write(line + '\n');
}
