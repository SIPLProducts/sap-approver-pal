import { afterEach, describe, expect, it, vi } from "vitest";
import { buildUpdateData } from "./price-master-payload";

const state = vi.hoisted(() => ({ proxy: false }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = { middleware: () => chain, inputValidator: () => chain, handler: (handler: unknown) => handler };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const config = { id: "test-config", name: "IWM_PMU_EDIT_API", is_active: true, http_method: "PUT", auth_type: state.proxy ? "proxy" : "none", endpoint_url: "https://sap.invalid/update" };
      const chain = {
        select: () => chain,
        eq: () => chain,
        in: async () => ({ data: [config] }),
        maybeSingle: async () => ({ data: table === "sap_global_settings"
          ? { connection_mode: state.proxy ? "via_proxy" : "direct", middleware_url: "https://middleware.invalid" } : null }),
        insert: async () => ({ error: null }),
      };
      return chain;
    },
  },
}));
import { updatePriceMaster } from "./price-master.functions";

type Handler = (args: {
  data: { rows: Record<string, unknown>[]; user_name: string; password: string };
  context: { userId: string; supabase: unknown };
}) => Promise<{ results: { ok: boolean }[] }>;

function profileClient(sapUserId: string, error: unknown = null) {
  const chain = {
    select: vi.fn(() => chain), eq: vi.fn(() => chain),
    maybeSingle: vi.fn(async () => ({ data: { sap_user_id: sapUserId }, error })),
  };
  return { client: { from: vi.fn(() => chain) }, chain };
}
afterEach(() => { vi.unstubAllGlobals(); state.proxy = false; });

describe("Price Master Update outbound user name", () => {
  for (const proxy of [false, true]) {
    for (const loginId of ["LOGIN_A", "LOGIN_B"]) {
      it(`uses ${loginId} for every row through ${proxy ? "raw middleware" : "direct SAP"}`, async () => {
        state.proxy = proxy;
        const response = { TYPE: "S", STATUS: "Updated" };
        const transport = vi.fn(async () => new Response(JSON.stringify(proxy ? { data: response } : response), { status: 200 }));
        vi.stubGlobal("fetch", transport);
        const profile = profileClient(loginId);
        const rows = [
          { WERKS: "3605", KUNNR: "1001183", PRICE: "25,000.00", MF_VALID_FROM: "0000-00-00", user_name: "ROW_USER" },
          { WERKS: "3801", PRICE: "125.50", PRICE_REMARKS: " unchanged " },
        ];
        const result = await (updatePriceMaster as unknown as Handler)({
          data: { rows, user_name: "HARDCODED_CALLER", password: "existing-input" },
          context: { userId: "authenticated-account", supabase: profile.client },
        });
        expect(profile.chain.eq).toHaveBeenCalledWith("id", "authenticated-account");
        expect(profile.chain.maybeSingle).toHaveBeenCalledOnce();
        expect(transport).toHaveBeenCalledTimes(2);
        const calls = transport.mock.calls as unknown as [string, RequestInit][];
        calls.forEach(([url, options], index) => {
          const wire = JSON.parse(String(options.body));
          expect(url).toBe(proxy ? "https://middleware.invalid/sap/raw-invoke" : "https://sap.invalid/update");
          expect(options.method).toBe(proxy ? "POST" : "PUT");
          const payload = proxy ? wire.inputs : wire;
          expect(payload).toEqual({ update: { user_name: loginId, data: buildUpdateData(rows[index]!) } });
          if (proxy) expect(wire).toMatchObject({ configId: "test-config", raw: true });
        });
        expect(result.results.map((r) => r.ok)).toEqual([true, true]);
      });
    }
  }
  for (const failure of ["missing", "lookup error"] as const) {
    it(`sends no request on ${failure}`, async () => {
      const transport = vi.fn();
      vi.stubGlobal("fetch", transport);
      await expect((updatePriceMaster as unknown as Handler)({
        data: { rows: [{ WERKS: "3605" }], user_name: "HARDCODED_CALLER", password: "existing-input" },
        context: { userId: "authenticated-account", supabase: profileClient(failure === "missing" ? " " : "LOGIN_A", failure === "lookup error" ? { message: "lookup failed" } : null).client },
      })).rejects.toThrow("Could not determine the signed-in SAP user.");
      expect(transport).not.toHaveBeenCalled();
    });
  }
});
