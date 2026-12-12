import { describe, expect, it } from "vitest";
import { isSupportedPushEndpoint } from "@/lib/notifications/push-endpoint";

describe("Web Push endpoint validation", () => {
  it("accepts known browser push services", () => {
    expect(isSupportedPushEndpoint("https://fcm.googleapis.com/fcm/send/subscription")).toBe(true);
    expect(isSupportedPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/subscription")).toBe(true);
    expect(isSupportedPushEndpoint("https://web.push.apple.com/subscription")).toBe(true);
    expect(isSupportedPushEndpoint("https://wns2-ab.notify.windows.com/w/?token=subscription")).toBe(true);
  });

  it("rejects arbitrary or unsafe endpoints", () => {
    expect(isSupportedPushEndpoint("https://attacker.example/push")).toBe(false);
    expect(isSupportedPushEndpoint("http://fcm.googleapis.com/push")).toBe(false);
    expect(isSupportedPushEndpoint("https://127.0.0.1/push")).toBe(false);
    expect(isSupportedPushEndpoint("https://user@fcm.googleapis.com/push")).toBe(false);
    expect(isSupportedPushEndpoint("https://fcm.googleapis.com:8443/push")).toBe(false);
    expect(isSupportedPushEndpoint("not a URL")).toBe(false);
  });
});
