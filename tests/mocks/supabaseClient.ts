/*
 * Cliente Supabase falso: registra cada cadeia de chamadas (from/select/eq/...) e a entrega a um
 * handler, que devolve { data, error }. Os testes plugam o "servidor" em memória (fakeServer.ts).
 */
export type Op = { method: string; args: unknown[] };
export type Call =
  | { kind: 'query'; table: string; ops: Op[] }
  | { kind: 'rpc'; fn: string; args: Record<string, unknown> };
export type Result = { data: unknown; error: { message: string; code?: string } | null };
type Handler = (call: Call) => Result | Promise<Result>;

let handler: Handler = () => ({ data: null, error: { message: 'handler não configurado' } });
export const calls: Call[] = [];

export const setHandler = (next: Handler) => {
  handler = next;
  calls.length = 0;
};

function builder(table: string) {
  const ops: Op[] = [];
  const proxy: Record<string, unknown> = {};
  const record = (method: string) => (...args: unknown[]) => {
    ops.push({ method, args });
    return proxy;
  };
  for (const method of ['select', 'insert', 'update', 'delete', 'eq', 'order', 'range', 'limit', 'single', 'maybeSingle']) {
    proxy[method] = record(method);
  }
  proxy.then = (resolve: (value: Result) => unknown, reject: (reason: unknown) => unknown) => {
    const call: Call = { kind: 'query', table, ops };
    calls.push(call);
    return Promise.resolve(handler(call)).then(resolve, reject);
  };
  return proxy;
}

export const supabase = {
  from: (table: string) => builder(table),
  rpc: (fn: string, args: Record<string, unknown>) => {
    const call: Call = { kind: 'rpc', fn, args };
    calls.push(call);
    return Promise.resolve(handler(call));
  },
};
