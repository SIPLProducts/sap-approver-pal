import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { getCustomerConfig } from "@/lib/sap/customer.functions";
import { runSapApi } from "@/lib/sap/sap.functions";

interface Props {
  value: string;
  onChange: (v: string) => void;
  plants?: string[];
  placeholder?: string;
  listClassName?: string;
  /** Noun used in UI texts (default "customer"). */
  entityLabel?: string;
  disabled?: boolean;
  className?: string;
  onEnter?: () => void;
  /** Override the default Customer_Fetch_API config id (e.g. 90%_CUST_API). */
  configId?: string | null;
  /** Override the request payload sent to the configured API. */
  inputs?: Record<string, unknown>;
  /** Response field that holds the option code (default KUNNR). */
  codeField?: string;
  /** Response field that holds the option text (default NAME1). */
  textField?: string;
  /** Show options in the exact order the API returned them (no sorting). */
  preserveOrder?: boolean;
}

export interface CustomerOption {
  code: string;
  text: string;
}

const CODE_KEYS = ["KUNNR", "CUSTOMER", "Customer", "customer", "KUNAG", "CUST_CODE"];
const TEXT_KEYS = ["NAME1", "NAME", "CUSTOMER_NAME", "Name", "name", "DESCRIPTION"];

export function extractCustomerOptions(
  resp: unknown,
  codeKeys: string[] = CODE_KEYS,
  textKeys: string[] = TEXT_KEYS,
  preserveOrder = false,
): CustomerOption[] {
  let r: any = resp;
  for (let i = 0; i < 2 && typeof r === "string"; i++) {
    const t = r.trim();
    if (!t || !/^[\[{"]/.test(t)) break;
    try { r = JSON.parse(t); } catch { break; }
  }
  let rows: any[] = [];
  if (Array.isArray(r)) rows = r;
  else if (r && typeof r === "object") {
    const candidates = [r.DATA, r.data?.DATA, r.data, r.ITEMS, r.items, r.RESULTS, r.results, r.CUSTOMER_LIST];
    rows = candidates.find((c) => Array.isArray(c)) ?? [];
    if (!rows.length) {
      for (const v of Object.values(r)) {
        if (Array.isArray(v)) { rows = v; break; }
      }
    }
    if (!rows.length && codeKeys.some((k) => r[k] != null)) rows = [r];
  }
  const map = new Map<string, string>();
  const isValidCode = (c: string) => /[a-z0-9]/i.test(c);
  for (const row of rows) {
    if (row == null) continue;
    if (typeof row === "string" || typeof row === "number") {
      const c = String(row).trim();
      if (c && isValidCode(c) && !map.has(c)) map.set(c, "");
      continue;
    }
    let code = "";
    for (const k of codeKeys) {
      const v = row?.[k];
      if (v != null && String(v).trim()) { code = String(v).trim(); break; }
    }
    if (!code || !isValidCode(code)) continue;
    let text = "";
    for (const k of textKeys) {
      const v = row?.[k];
      if (v != null && String(v).trim()) { text = String(v).trim(); break; }
    }
    if (!map.has(code) || (text && !map.get(code))) map.set(code, text);
  }
  const list = Array.from(map.entries()).map(([code, text]) => ({ code, text }));
  return preserveOrder ? list : list.sort((a, b) => a.code.localeCompare(b.code));
}

export function CustomerSelect({
  value,
  onChange,
  plants,
  entityLabel = "customer",
  placeholder,
  disabled,
  className,
  onEnter: _onEnter,
  configId: configIdOverride,
  inputs: inputsOverride,
  codeField,
  textField,
  listClassName,
  preserveOrder,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const PAGE_SIZE = 50;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const getCfg = useServerFn(getCustomerConfig);
  const runApi = useServerFn(runSapApi);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!open) {
      setSearch("");
      setDebouncedSearch("");
      setVisibleCount(PAGE_SIZE);
    }
  }, [open]);

  const hasOverride = configIdOverride !== undefined;
  const cfgQuery = useQuery({
    queryKey: ["sap-customer-config"],
    queryFn: () => getCfg(),
    staleTime: 10 * 60 * 1000,
    enabled: !hasOverride,
  });

  const configId = hasOverride ? configIdOverride : (cfgQuery.data?.configId ?? null);
  const plantKey = (plants ?? []).join(",");
  const inputsKey = JSON.stringify(inputsOverride ?? null);

  const custQuery = useQuery({
    queryKey: ["sap-customers", configId, plantKey, inputsKey],
    enabled: !!configId && open,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const inputs: Record<string, unknown> = { ...(inputsOverride ?? {}) };
      if (!inputsOverride && plants && plants.length > 0) {
        inputs.PLANT = plants[0];
        inputs.PLANTS = plants;
        inputs.VKORG = plants[0];
      }
      const resp: any = await runApi({ data: { configId: configId!, inputs } });
      const payload = resp?.data ?? resp;
      console.debug("[F4]", configId, typeof payload, Array.isArray(payload) ? payload.length : "");
      const opts = extractCustomerOptions(
        payload,
        codeField ? [codeField, ...CODE_KEYS] : CODE_KEYS,
        textField ? [textField, ...TEXT_KEYS] : TEXT_KEYS,
        preserveOrder,
      );
      if (!opts.length) {
        const msg = typeof payload === "string" && payload.trim() && !/^[\[{]/.test(payload.trim())
          ? payload.trim()
          : (payload?.MESSAGE ?? payload?.message ?? resp?.error);
        if (msg && typeof msg === "string") throw new Error(msg);
      }
      return opts;
    },
  });

  const customers = useMemo(() => custQuery.data ?? [], [custQuery.data]);
  const selectedOption = useMemo(
    () => customers.find((c) => c.code === value),
    [customers, value],
  );
  const triggerLabel = value
    ? selectedOption && selectedOption.text && selectedOption.text !== selectedOption.code
      ? `${selectedOption.code} - ${selectedOption.text}`
      : value
    : "";

  const hasQuery = debouncedSearch.length >= 1;
  const filtered = useMemo(() => {
    if (!hasQuery) return customers;
    const q = debouncedSearch.toLowerCase();
    return customers.filter(
      (c) => c.code.toLowerCase().includes(q) || c.text.toLowerCase().includes(q),
    );
  }, [customers, debouncedSearch, hasQuery]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [debouncedSearch, customers]);

  const visible = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const hasMore = filtered.length > visibleCount;

  useEffect(() => {
    if (!hasMore || !loadMoreRef.current) return;
    const el = loadMoreRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((c) => c + PAGE_SIZE);
        }
      },
      { root: el.closest("[cmdk-list]") as Element | null, threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, visibleCount, filtered.length]);

  // Fallback to plain input when config is missing
  if (!cfgQuery.isLoading && !configId) {
    return (
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && _onEnter?.()}
        placeholder="optional"
        className={cn("h-9 font-mono", className)}
        disabled={disabled}
      />
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled || cfgQuery.isLoading}
          className={cn(
            "h-9 w-full justify-between",
            !value && "text-muted-foreground font-sans",
            className,
          )}
        >
          {cfgQuery.isLoading ? (
            <span className="flex items-center gap-2 font-sans">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading…
            </span>
          ) : (
            <span className="truncate text-left">{triggerLabel || placeholder || `Select ${entityLabel}…`}</span>
          )}
          <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="z-[1000] w-[380px] p-0 max-h-[60vh]"
        align="start"
        side="bottom"
        sideOffset={6}
        avoidCollisions={false}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={`Search ${entityLabel}…`}
            className="h-9"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList
            className={cn("max-h-[calc(60vh-3rem)]", listClassName)}
            onWheel={(e) => e.stopPropagation()}
          >
            {custQuery.isLoading ? (
              <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Fetching {entityLabel}s…
              </div>
            ) : custQuery.isError ? (
              <div className="px-3 py-4 text-xs text-destructive space-y-1">
                <div className="font-medium">Failed to load {entityLabel}s.</div>
                <div className="text-[11px] opacity-80 break-words">
                  {(custQuery.error as Error)?.message ?? "Unknown error"}
                </div>
                <button className="underline" onClick={() => custQuery.refetch()}>
                  Retry
                </button>
              </div>
            ) : customers.length === 0 ? (
              <div className="px-3 py-4 text-xs text-muted-foreground">
                No {entityLabel}s returned by SAP.
              </div>
            ) : filtered.length === 0 ? (
              <div className="px-3 py-4 text-xs text-muted-foreground">No {entityLabel} found.</div>
            ) : (
              <>
                <CommandGroup>
                  {visible.map((c) => (
                    <CommandItem
                      key={c.code}
                      value={`${c.code} ${c.text}`}
                      onSelect={() => {
                        onChange(c.code === value ? "" : c.code);
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-3.5 w-3.5",
                          value === c.code ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <span className="font-mono">{c.code}</span>
                      {c.text && c.text !== c.code && (
                        <span className="ml-2 text-muted-foreground truncate">— {c.text}</span>
                      )}
                    </CommandItem>
                  ))}
                  {hasMore && (
                    <CommandItem
                      value="__load_more__"
                      onSelect={() => setVisibleCount((c) => c + PAGE_SIZE)}
                      className="justify-center text-xs text-muted-foreground"
                    >
                      <div ref={loadMoreRef} className="w-full text-center">
                        Load more (showing {visible.length} of {filtered.length})
                      </div>
                    </CommandItem>
                  )}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
