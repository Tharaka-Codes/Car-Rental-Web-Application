import { notFound } from "next/navigation";
import { meta, pages, site } from "@/lib/site";
import { Fleet } from "@/components/fleet";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Phone, MapPin, Mail, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
type Props = { params: Promise<{ section: string }> };
function path(key: string) {
  const url = ("/" + key) as keyof typeof pages;
  if (!Object.hasOwn(pages, url)) notFound();
  return url;
}
export async function generateMetadata({ params }: Props) {
  return meta(path((await params).section));
}
export default async function Section({ params }: Props) {
  const url = path((await params).section);
  const c = await site(),
    s = c.settings;
  return (
    <>
      <div className="bg-muted py-14">
        <div className="wrap">
          <p className="eyebrow mb-4">{s.name}</p>
          <h1>{url === "/faq" ? "Frequently asked questions" : pages[url]}</h1>
        </div>
      </div>
      {url === "/vehicles" ? (
        <Fleet catalog={c} />
      ) : (
        <div className="wrap mt-12">
          {url === "/gallery" ? (
            <div className="columns-2 gap-3 sm:gap-5 lg:columns-3">
              {c.gallery.map((p, index) => (
                <Image
                  key={p.id}
                  width={p.width ?? 700}
                  height={p.height ?? 365}
                  loading={index === 0 ? "eager" : "lazy"}
                  src={p.image}
                  alt={p.caption}
                  className="mb-3 block h-auto w-full break-inside-avoid sm:mb-5"
                  sizes="(min-width:1440px) 414px, (min-width:1024px) 30vw, 45vw"
                />
              ))}
            </div>
          ) : url === "/faq" ? (
            <Accordion className="max-w-3xl mx-auto">
              {c.faq.map((p) => (
                <AccordionItem key={p.id}>
                  <AccordionTrigger className="text-xl py-6">
                    {p.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-lg">
                    {p.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            <div className="grid md:grid-cols-2 gap-10 items-center">
              <Image
                loading="eager"
                src={s.hero}
                width={960}
                height={660}
                sizes="(min-width:768px) 45vw,90vw"
                className="w-full aspect-[1.5] object-cover object-right"
                alt={s.name}
              />
              <div className="grid gap-6 text-xl">
                <h2>{s.name}</h2>
                {url === "/about" ? (
                  <p className="whitespace-pre-line">{s.about}</p>
                ) : (
                  <>
                    <p>
                      Call or email us for help with a package or reservation.
                    </p>
                    <a className="flex gap-4" href={"tel:" + s.phone}>
                      <Phone />
                      {s.phone}
                    </a>
                    <a
                      className="flex gap-4 break-all"
                      href={"mailto:" + s.email}
                    >
                      <Mail />
                      {s.email}
                    </a>
                    <p className="flex gap-4">
                      <MapPin />
                      {s.area}
                    </p>
                  </>
                )}
                <Link
                  href="/vehicles"
                  className="font-bold text-deep flex gap-3"
                >
                  Explore vehicles <ArrowRight />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
