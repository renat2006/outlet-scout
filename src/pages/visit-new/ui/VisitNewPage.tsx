import { useTranslations } from "next-intl";
import type { AgentCityOption, CountryCatalog, MallOption } from "@/entities/geo";
import type { OutletListItem } from "@/entities/outlet";
import { VisitWizard } from "@/features/submit-visit";
import { ButtonLink } from "@/shared/ui";

interface VisitNewPageProps {
  locale: string;
  userId: string;
  cities: AgentCityOption[];
  initialCityId: string | null;
  initialMalls: MallOption[];
  initialMallId?: string;
  initialFloor?: string;
  initialOutlets: OutletListItem[];
  initialCatalog: CountryCatalog;
}

export function VisitNewPage({
  locale,
  userId,
  cities,
  initialCityId,
  initialMalls,
  initialMallId,
  initialFloor,
  initialOutlets,
  initialCatalog,
}: VisitNewPageProps) {
  const t = useTranslations("visit");

  if (!initialCityId || cities.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col items-center justify-center gap-5 px-5 py-12 text-center">
        <h1 className="text-[24px] leading-8 font-semibold text-ink">{t("checklistTitle")}</h1>
        <p className="text-[15px] leading-5 text-ink-secondary">{t("emptyCities")}</p>
        <ButtonLink href={`/${locale}/app`} variant="secondary" size="mobile" fullWidth>
          {t("success.home")}
        </ButtonLink>
      </main>
    );
  }

  return (
    <VisitWizard
      locale={locale}
      userId={userId}
      cities={cities}
      initialCityId={initialCityId}
      initialMalls={initialMalls}
      initialMallId={initialMallId}
      initialFloor={initialFloor}
      initialOutlets={initialOutlets}
      initialCatalog={initialCatalog}
    />
  );
}
