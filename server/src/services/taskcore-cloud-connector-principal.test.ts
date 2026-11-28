import { expect, it } from "vitest";
import { taskcoreCloudEnrollmentPrincipal } from "./taskcore-cloud-connector-principal.js";

it("uses the same enrollment principal namespace for users and local board actors", () => {
  expect(taskcoreCloudEnrollmentPrincipal({ userId: "fixture-user", source: "session" })).toBe("user:fixture-user");
  expect(taskcoreCloudEnrollmentPrincipal({ source: "local_implicit" })).toBe("source:local_implicit");
  expect(taskcoreCloudEnrollmentPrincipal({ userId: "source:local_implicit" })).toBe("user:source:local_implicit");
  expect(taskcoreCloudEnrollmentPrincipal({})).toBe("source:board");
});
