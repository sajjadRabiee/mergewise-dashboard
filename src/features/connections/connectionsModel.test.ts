import { describe, expect, test } from "vitest";
import { errorText, hostAddress, hostName } from "./connectionsModel";

describe("connection helpers", () => {
  test("errorText", () => {
    expect(errorText("token-expired", "GitLab")).toBe("The token expired. GitLab answered 401.");
    expect(errorText("read-token-can-write", "GitHub")).toBe(
      "The read token can write. Create a read-only token and paste it again.",
    );
    expect(errorText("host-error 502", "GitHub")).toBe("Last check failed: host-error 502");
  });

  test("hostName and hostAddress", () => {
    expect(hostName("github")).toBe("GitHub");
    expect(hostName("gitlab")).toBe("GitLab");
    expect(hostAddress("https://gitlab.example.com/")).toBe("gitlab.example.com");
  });
});
