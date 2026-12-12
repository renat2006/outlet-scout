"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useState } from "react";
import { Maximize2, Minimize2, Segmented } from "@/shared/ui";

interface VisitsSplitLayoutProps {
  header: ReactNode;
  stats: ReactNode;
  listSlot: ReactNode;
  mapSlot: ReactNode;
}

export function VisitsSplitLayout({ header, stats, listSlot, mapSlot }: VisitsSplitLayoutProps) {
  const t = useTranslations("admin.visits");
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    function restore(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector("[data-drawer-body]"))
        setExpanded(false);
    }
    window.addEventListener("keydown", restore);
    return () => window.removeEventListener("keydown", restore);
  }, [expanded]);
  const label = t(expanded ? "restoreMap" : "expandMap");
  const Icon = expanded ? Minimize2 : Maximize2;
  return (
    <div className="mx-auto flex h-full w-full max-w-[1800px] flex-col gap-3">
      <div className={expanded ? "hidden" : mobileView === "map" ? "hidden lg:block" : "block"}>
        {header}
      </div>
      <div className={expanded ? "hidden" : "lg:hidden"}>
        <Segmented
          legend={t("viewToggleLabel")}
          hideLegend
          options={[
            { value: "list", label: t("viewList") },
            { value: "map", label: t("viewMap") },
          ]}
          value={mobileView}
          onChange={setMobileView}
        />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(350px,2fr)_minmax(0,3fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-4">
        <div
          className={
            expanded
              ? "hidden"
              : mobileView === "map"
                ? "hidden lg:contents"
                : "flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain lg:contents"
          }
        >
          <div className="lg:col-span-2">{stats}</div>
          <div
            data-testid="visit-results"
            className="flex max-lg:shrink-0 min-h-0 flex-col gap-3 lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-gutter:stable] [&>*]:shrink-0"
          >
            {listSlot}
          </div>
        </div>
        <div
          data-expanded-map={expanded ? "true" : undefined}
          className={
            expanded
              ? "fixed inset-0 z-30 bg-bg"
              : `relative min-h-0 min-w-0 ${mobileView === "list" ? "hidden lg:block" : "block"}`
          }
        >
          {mapSlot}
          <button
            type="button"
            aria-label={label}
            title={label}
            onClick={() => setExpanded((value) => !value)}
            className="absolute right-3 bottom-14 z-10 inline-flex size-11 cursor-pointer items-center justify-center rounded-xl border border-hairline bg-bg text-ink shadow-sm hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent sm:top-3 sm:right-auto sm:left-3"
          >
            <Icon className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
