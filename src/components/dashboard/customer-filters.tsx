"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { inputClass } from "@/components/ui/field";
import { cn } from "@/lib/cn";

const STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  { value: "ACTIVE", label: "Ativos" },
  { value: "TRIAL", label: "Em teste" },
  { value: "CHURNED", label: "Cancelados" },
];

const TIER_OPTIONS = [
  { value: "", label: "Todas as faixas" },
  { value: "STARTER", label: "Starter" },
  { value: "GROWTH", label: "Growth" },
  { value: "SCALE", label: "Scale" },
];

/**
 * Filtros vivem na URL (?q=&status=&tier=), então a página é compartilhável e o
 * botão voltar funciona. A busca por texto espera 300 ms de pausa na digitação.
 */
export function CustomerFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [pushedQuery, setPushedQuery] = useState(urlQuery);
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery);
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A URL mudou por fora (ex.: link "limpar filtros"): sincroniza o campo de busca.
  if (urlQuery !== seenUrlQuery) {
    setSeenUrlQuery(urlQuery);
    if (urlQuery !== pushedQuery) {
      setQuery(urlQuery);
      setPushedQuery(urlQuery);
    }
  }

  useEffect(() => () => clearTimeout(debounce.current), []);

  function update(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  function onQueryChange(value: string) {
    setQuery(value);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      setPushedQuery(value.trim());
      update("q", value.trim());
    }, 300);
  }

  const selectClass = cn(inputClass, "w-auto min-w-36 pr-8");

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center" aria-busy={isPending}>
      <label className="sr-only" htmlFor="customer-search">
        Buscar clientes
      </label>
      <input
        id="customer-search"
        type="search"
        placeholder="Buscar por nome, e-mail ou empresa"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        className={cn(inputClass, "sm:max-w-xs")}
      />
      <label className="sr-only" htmlFor="customer-status">
        Status
      </label>
      <select
        id="customer-status"
        className={selectClass}
        value={searchParams.get("status") ?? ""}
        onChange={(event) => update("status", event.target.value)}
      >
        {STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="customer-tier">
        Faixa
      </label>
      <select
        id="customer-tier"
        className={selectClass}
        value={searchParams.get("tier") ?? ""}
        onChange={(event) => update("tier", event.target.value)}
      >
        {TIER_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className={cn("text-xs text-muted transition-opacity", isPending ? "opacity-100" : "opacity-0")} aria-live="polite">
        {isPending ? "Atualizando..." : ""}
      </span>
    </div>
  );
}
