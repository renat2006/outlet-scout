"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";

interface VisitDrawerShellProps {
  closeHref: string;
  ariaLabelledBy: string;
  children: ReactNode;
}

export function VisitDrawerShell({ closeHref, ariaLabelledBy, children }: VisitDrawerShellProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const closeEl = containerRef.current?.querySelector<HTMLElement>('[data-drawer-close="true"]');
    closeEl?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        router.push(closeHref, { scroll: false });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeHref, router]);

  useEffect(() => {
    if (typeof window === "undefined" || window.innerWidth >= 1024) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  return (
    <section
      ref={containerRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={ariaLabelledBy}
      className="fixed inset-0 z-40 flex flex-col bg-bg lg:inset-y-0 lg:right-0 lg:left-auto lg:w-[460px] lg:border-l lg:border-hairline lg:shadow-[var(--shadow-float)]"
    >
      {children}
    </section>
  );
}
