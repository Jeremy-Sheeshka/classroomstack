// Typed errors so the UI can tell a teacher what went wrong in plain words.
export class ValidationError extends Error {
  readonly issues: string[];
  constructor(message: string, issues: string[] = []) {
    super(issues.length ? `${message}: ${issues.join('; ')}` : message);
    this.name = 'ValidationError';
    this.issues = issues;
  }
}

/** Someone else (another tab or device) changed the document first. */
export class ConflictError extends Error {
  readonly current: unknown;
  constructor(message: string, current?: unknown) {
    super(message);
    this.name = 'ConflictError';
    this.current = current;
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

/** The browser or server is out of space for this teacher. */
export class StorageFullError extends Error {
  constructor(message = 'storage is full') {
    super(message);
    this.name = 'StorageFullError';
  }
}
