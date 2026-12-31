import { afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ proxy: false }));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = {
      middleware: () => chain,
      inputValidator: () => chain,
      handler: (handler: unknown) => handler,
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        maybeSingle: async () => ({ data: table === "sap_api_configs"
          ? { id: "test-config", is_active: true, http_method: "POST", auth_type: state.proxy ? "proxy" : "none", endpoint_url: "https://sap.invalid/read" }
          : table === "sap_global_settings"
            ? { connection_mode: state.proxy ? "via_proxy" : "direct", middleware_url: "https://middleware.invalid" }
            : null }),
        insert: async () => ({ error: null }),
      };
      return chain;
    },
  },
}));

import { fetchPriceMaster } from "./price-master.functions";

type Handler = (args: {
  data: { plants: string[]; mode: "display" | "update"; user_name: string; password: string };
  context: { userId: string; supabase: unknown };
}) => Promise<unknown>;

function profileClient(sapUserId: string) {
  const chain = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    maybeSingle: async () => ({ data: { sap_user_id: sapUserId }, error: null }),
  };
  return { client: { from: vi.fn(() => chain) }, chain };
}

afterEach(() => { vi.unstubAllGlobals(); state.proxy = false; });

describe("Price Master Execute outbound requests", () => {
  for (const proxy of [false, true]) {
    for (const mode of ["display", "update"] as const) {
      it(`sends the authenticated SAP ID through ${proxy ? "raw middleware" : "direct SAP"} in ${mode} mode`, async () => {
        state.proxy = proxy;
        const transport = vi.fn(async () => new Response(JSON.stringify(proxy ? { data: [{ WERKS: "3601" }] } : [{ WERKS: "3601" }]), { status: 200 }));
        vi.stubGlobal("fetch", transport);
        const profile = profileClient("LOGGED_IN_SAP_USER");
        await (fetchPriceMaster as unknown as Handler)({
          data: { plants: ["3601"], mode, user_name: "EXISTING_INPUT", password: "test-value" },
          context: { userId: "authenticated-account", supabase: profile.client },
        });
        expect(profile.chain.eq).toHaveBeenCalledWith("id", "authenticated-account");
        expect(transport).toHaveBeenCalledOnce();
        const [url, options] = (transport.mock.calls as unknown as [string, RequestInit][])[0]!;
        const wire = JSON.parse(String(options.body));
        expect(url).toBe(proxy ? "https://middleware.invalid/sap/raw-invoke" : "https://sap.invalid/read");
        const payload = proxy ? wire.inputs : wire;
        expect(payload).toEqual({ get_data: {
          user_id: "LOGGED_IN_SAP_USER", plant: [{ plant: "3601" }], kunnr: [],
          R_DIS: mode === "display" ? "X" : "", R_UPD: mode === "update" ? "X" : "",
          user_name: mode === "update" ? "EXISTING_INPUT" : "", PASSWORD: mode === "update" ? "test-value" : "",
        } });
      });
    }
  }

  it("does not call SAP without a signed-in SAP login ID", async () => {
    const transport = vi.fn();
    vi.stubGlobal("fetch", transport);
    await expect((fetchPriceMaster as unknown as Handler)({
      data: { plants: ["3601"], mode: "display", user_name: "OTHER", password: "test-value" },
      context: { userId: "authenticated-account", supabase: profileClient("").client },
    })).rejects.toThrow("Could not determine the signed-in SAP user.");
    expect(transport).not.toHaveBeenCalled();
  });
});