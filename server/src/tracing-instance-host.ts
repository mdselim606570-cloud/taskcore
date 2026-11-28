export function tracingInstanceHost(env: NodeJS.ProcessEnv): string | undefined {
  if (env.TASKCORE_TRACING_INSTANCE_HOST !== "true" || !env.TASKCORE_PUBLIC_URL) return;
  const url = URL.parse(env.TASKCORE_PUBLIC_URL);
  if (url?.protocol === "https:" || url?.protocol === "http:") return url.hostname;
}
