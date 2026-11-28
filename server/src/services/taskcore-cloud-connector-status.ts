import {
  taskcoreCloudConnectorEnrollmentStatus,
  type TaskcoreCloudConnectorEnrollmentStatus,
} from "./taskcore-cloud-connector-enrollment.js";
import {
  createTaskcoreCloudConnector,
  isTransientTaskcoreCloudConnectorError,
  taskcoreCloudConnectorConfigFromEnv,
} from "./taskcore-cloud-connector.js";

export async function reconcileTaskcoreCloudConnectorEnrollmentStatus(
  env: NodeJS.ProcessEnv = process.env,
  request: typeof fetch = fetch,
  onRemoved?: () => Promise<unknown>,
): Promise<TaskcoreCloudConnectorEnrollmentStatus> {
  const local = taskcoreCloudConnectorEnrollmentStatus(env);
  if (!local.configured) return local;
  const config = taskcoreCloudConnectorConfigFromEnv(env);
  if (!config) return { ...local, configured: false, status: "not_configured" };
  try {
    const status = await createTaskcoreCloudConnector({ config, request }).getConfirmedInstanceStatus();
    if (status === "active") return { ...local, configured: true, status: "active" };
    if (status === "suspended") return { ...local, configured: false, status: "suspended" };
    if (status === "removed") await onRemoved?.().catch(() => undefined);
    return { ...local, configured: false, status: "not_configured" };
  } catch (error) {
    return {
      ...local,
      configured: false,
      status: isTransientTaskcoreCloudConnectorError(error) ? "unreachable" : "unverified",
    };
  }
}
