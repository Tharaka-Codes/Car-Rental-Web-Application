import { site, pages } from "@/lib/site";
import { Navigation } from "@/components/navigation";
import { Brand } from "@/components/brand";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { settings: s } = await site();
  return (
    <>
      <Navigation name={s.name} pages={pages} />
      <main className="min-h-[72vh]">{children}</main>
      <footer className="bg-muted mt-20">
        <div className="wrap flex flex-wrap items-start justify-between gap-8 py-12">
          <div>
            <Brand name={s.name} />
            <p className="mt-3">{s.area}</p>
          </div>
          <div className="grid grid-cols-2 gap-x-10 gap-y-2">
            {Object.entries(pages).map(([url, text]) => (
              <Link key={url} href={url}>
                {text}
              </Link>
            ))}
          </div>
          <div className="grid gap-2">
            <a href={"tel:" + s.phone}>{s.phone}</a>
            <a href={"mailto:" + s.email}>{s.email}</a>
          </div>
        </div>
      </footer>
    </>
  );
}
