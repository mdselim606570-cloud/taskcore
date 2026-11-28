import { isCloudManagedInstance } from "./cloud-instance.js";

export function taskcoreGoogleSignInAvailable(): boolean {
  return isCloudManagedInstance();
}
