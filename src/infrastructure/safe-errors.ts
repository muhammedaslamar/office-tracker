import { DrizzleQueryError } from "drizzle-orm";

function findQueryError(error: unknown): DrizzleQueryError | undefined {
  if (error instanceof DrizzleQueryError) return error;
  if (error instanceof Error) return findQueryError(error.cause);
}

/** The first reason of a problem. */
export function rootOf(error: Error): Error {
  /* A host with two addresses gives one error for each. */
  if (error instanceof AggregateError && error.errors[0] instanceof Error)
    return rootOf(error.errors[0]);
  return error.cause instanceof Error ? rootOf(error.cause) : error;
}

/** The reason of a problem, without the query and its values. Those can hold names and password hashes. */
export function withoutValues(error: unknown): unknown {
  if (!findQueryError(error)) return error;
  const { message, code } = rootOf(error as Error) as Error & { code?: string };
  return new Error(`Database error${code ? ` ${code}` : ""}: ${message}`);
}

/** The same object, but database errors of its functions are safe to write into a log. */
export function withSafeErrors<T extends object>(service: T): T {
  const fail = (error: unknown) => {
    throw withoutValues(error);
  };
  return new Proxy(service, {
    get(target, key) {
      const value: unknown = Reflect.get(target, key);
      if (typeof value !== "function") return value;
      return (...input: unknown[]) => {
        const result: unknown = value.apply(target, input);
        return result instanceof Promise ? result.catch(fail) : result;
      };
    },
  });
}
