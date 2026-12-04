export class RedirectError extends Error {
  constructor(url) {
    super(`NEXT_REDIRECT:${url}`);
    this.name = "RedirectError";
    this.url = url;
  }
}

export function redirect(url) {
  throw new RedirectError(url);
}

export function notFound() {
  const error = new Error("NEXT_NOT_FOUND");
  error.name = "NotFoundError";
  throw error;
}
