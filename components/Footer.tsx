import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { withLocale } from "@/lib/i18n";
import { getSiteContent } from "@/lib/site-content";

export async function Footer({ locale }: { locale: Locale }) {
  const isRu = locale === "ru";
  const content = await getSiteContent();
  const instagramHref = resolveSocialHref(content.footer.socialLinks.instagram, "https://www.instagram.com/qidra.io?igsh=M3J1eTZsNmR2cmFr");
  const whatsappHref = resolveSocialHref(content.footer.socialLinks.whatsapp);
  const projectLinks = uniqueLinks(content.footer.projectLinks);

  return (
    <footer className="border-t border-white/10 bg-qidra-dark text-white">
      <div className="page-shell grid gap-14 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
        <div className="grid content-start gap-10">
          <Image src="/assets/brand/qidra-logo-light.png" alt="Qidra" width={190} height={76} className="h-14 w-auto object-contain" />
          <div className="flex gap-5">
            <SocialLink kind="qidra" label="Qidra Messenger" href="https://web-qidra.com/@qidramarketplace" />
            <SocialLink kind="instagram" label="Instagram" href={instagramHref} />
            {whatsappHref ? <SocialLink kind="whatsapp" label="WhatsApp" href={whatsappHref} /> : null}
          </div>
        </div>
        <div className="grid gap-10 sm:grid-cols-2">
          <div className="grid content-start gap-3 text-16 leading-[1.45] text-white/70">
            <strong className="mb-1 text-14 font-semibold uppercase tracking-[0.08em] text-white">{isRu ? "Проекты" : "Projects"}</strong>
            {projectLinks.map((item) => (
              <Link key={`${item.href}-${item.label.en}`} href={localizedHref(item.href, locale)}>
                {item.label[locale]}
              </Link>
            ))}
          </div>
          <div className="grid content-start gap-3 text-16 leading-[1.45] text-white/70">
            <strong className="mb-1 text-14 font-semibold uppercase tracking-[0.08em] text-white">{isRu ? "О платформе" : "About platform"}</strong>
            {content.footer.aboutLinks.map((item) => (
              <Link key={`${item.href}-${item.label.en}`} href={localizedHref(item.href, locale)}>
                {item.label[locale]}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="page-shell grid gap-8 py-8 text-14 text-white/58 lg:grid-cols-[1.2fr_1fr_auto] lg:items-end">
          <p className="max-w-2xl">{content.footer.companyText}</p>
          <p>
            {content.footer.cooperationLabel[locale]}{" "}
            <a className="text-white" href={`mailto:${content.footer.cooperationEmail}`}>
              {content.footer.cooperationEmail}
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <span>{isRu ? "Русский" : "English"}</span>
            <Link href={withLocale(`/legal/${content.footer.privacySlug || "privacy"}`, locale)}>
              {isRu ? "Конфиденциальность" : "Privacy"}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function SocialLink({ kind, label, href }: { kind: "qidra" | "instagram" | "whatsapp"; label: string; href: string }) {
  return (
    <Link
      href={href}
      className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-qidra-gold hover:text-qidra-gold"
      aria-label={label}
    >
      <SocialIcon kind={kind} />
    </Link>
  );
}

function SocialIcon({ kind }: { kind: "qidra" | "instagram" | "whatsapp" }) {
  if (kind === "qidra") {
    return (
      <svg aria-hidden="true" className="size-7" fill="none" viewBox="0 0 28 28">
        <path d="M6 19v4l5-3h8a4 4 0 0 0 4-4V9a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v7a4 4 0 0 0 1 3Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        <circle cx="10" cy="12.5" r="1" fill="currentColor" />
        <circle cx="14" cy="12.5" r="1" fill="currentColor" />
        <circle cx="18" cy="12.5" r="1" fill="currentColor" />
      </svg>
    );
  }

  if (kind === "instagram") {
    return (
      <svg aria-hidden="true" className="size-7" fill="none" viewBox="0 0 28 28">
        <rect height="20" rx="6" stroke="currentColor" strokeWidth="2" width="20" x="4" y="4" />
        <circle cx="14" cy="14" r="4.6" stroke="currentColor" strokeWidth="2" />
        <circle cx="20" cy="8.4" fill="currentColor" r="1.3" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" className="size-7" fill="none" viewBox="0 0 28 28">
      <path d="M5.8 23.1 7 18.8a9.2 9.2 0 1 1 3.8 3.5l-5 1.2Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <path d="M11 9.9c.3-.7.7-.7 1.1-.7h.8c.3 0 .6.1.8.6l1 2.3c.1.4.1.7-.1.9l-.7.9c-.2.3-.2.5 0 .8.8 1.4 1.9 2.4 3.4 3 .3.1.6.1.8-.2l1-1.1c.2-.3.6-.4 1-.2l2.2 1c.4.2.6.5.6.8 0 1.2-.9 2.5-2.2 2.8-1.4.3-4.6-.3-7.3-3-2.8-2.8-3.6-6.1-3.2-7.5.1-.4.4-.7.8-.9Z" fill="currentColor" />
    </svg>
  );
}

function localizedHref(href: string, locale: Locale) {
  return href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:") ? href : withLocale(href, locale);
}

function resolveSocialHref(value: string | undefined, fallback: string): string;
function resolveSocialHref(value: string | undefined, fallback?: undefined): string | undefined;
function resolveSocialHref(value: string | undefined, fallback?: string) {
  if (!value || value === "#") return fallback;
  return value;
}

function uniqueLinks<T extends { href: string }>(links: T[]) {
  return links.filter((item, index) => links.findIndex((candidate) => candidate.href === item.href) === index);
}
