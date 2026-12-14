// checkIsAdmin gates admin-only UI. The Firebase Auth custom claim is the only
// source of truth — these tests pin that down so nobody "simplifies" it back to
// reading the retired, client-writable Firestore `isAdmin` field.
jest.mock("@/services/firebaseConfig", () => ({ auth: { currentUser: null } }));

import { auth } from "@/services/firebaseConfig";

import { checkIsAdmin } from "../admin";

const mockAuth = auth as unknown as { currentUser: any };

const userWithClaims = (claims: Record<string, unknown>) => ({
  getIdTokenResult: jest.fn().mockResolvedValue({ claims }),
});

describe("checkIsAdmin", () => {
  afterEach(() => {
    mockAuth.currentUser = null;
  });

  it("is false when signed out", async () => {
    await expect(checkIsAdmin()).resolves.toBe(false);
  });

  it("is true only when the admin claim is exactly true", async () => {
    mockAuth.currentUser = userWithClaims({ admin: true });
    await expect(checkIsAdmin()).resolves.toBe(true);

    mockAuth.currentUser = userWithClaims({ admin: "true" });
    await expect(checkIsAdmin()).resolves.toBe(false);

    mockAuth.currentUser = userWithClaims({});
    await expect(checkIsAdmin()).resolves.toBe(false);
  });

  it("passes forceRefresh through to the token fetch", async () => {
    mockAuth.currentUser = userWithClaims({ admin: true });
    await checkIsAdmin(true);
    expect(mockAuth.currentUser.getIdTokenResult).toHaveBeenCalledWith(true);
  });

  it("fails closed when the token fetch throws", async () => {
    mockAuth.currentUser = {
      getIdTokenResult: jest.fn().mockRejectedValue(new Error("network")),
    };
    await expect(checkIsAdmin()).resolves.toBe(false);
  });
});
