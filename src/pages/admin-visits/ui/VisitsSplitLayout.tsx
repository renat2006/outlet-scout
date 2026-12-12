"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useMemo, useState } from "react";
import { Segmented } from "@/shared/ui";

interface VisitsSplitLayoutProps {
  listSlot: ReactNode;
  mapSlot: ReactNode;
}

export function VisitsSplitLayout({ listSlot, mapSlot }: VisitsSplitLayoutProps) {
  const t = useTranslations("admin.visits");
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  const options = useMemo(
    () =>
      [
        { value: "list", label: t("viewList") },
        { value: "map", label: t("viewMap") },
      ] as const,
    [t],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="lg:hidden">
        <Segmented
          legend={t("viewToggleLabel")}
          hideLegend
          options={options}
          value={mobileView}
          onChange={setMobileView}
        />
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-5">
        <div className={mobileView === "list" ? "block" : "hidden lg:block"}>{listSlot}</div>
        <div className={mobileView === "map" ? "block" : "hidden lg:block"}>{mapSlot}</div>
      </div>
    </div>
  );
}
