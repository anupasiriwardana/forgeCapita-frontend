"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { getSettings, type SettingsDto } from "@/lib/api";

const STALE_MS = 60_000;

/** Public API settings (founder approval mode); getSettings never rejects, it falls back to "manual". */
export function useSettings(): UseQueryResult<SettingsDto> {
  return useQuery({
    queryKey: ["settings"],
    queryFn: ({ signal }) => getSettings(signal),
    staleTime: STALE_MS,
  });
}

/** True only when the API reports founder auto-approval (testing); false while loading. */
export function useFounderAutoApproval(): boolean {
  return useSettings().data?.founderApproval === "auto";
}
