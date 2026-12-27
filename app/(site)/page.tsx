import { headers } from "next/headers";
import { site, meta } from "@/lib/site";
import Image from "next/image";
import { Fleet } from "@/components/fleet";
export const generateMetadata = () => meta("/");
export default async function Home() {
  const c = await site(),
    s = c.settings;
  const [first, ...rest] = s.headline.split(",");
  return (
    <>
      <script
        nonce={(await headers()).get("x-nonce") ?? undefined}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "AutoRental",
            name: s.name,
            telephone: s.phone,
            email: s.email,
            areaServed: s.area,
            url: process.env.SITE_URL,
            image: new URL(s.hero, process.env.SITE_URL).href,
          }).replace(/</g, "\\u003c"),
        }}
      />
      <section className="hero-photo relative isolate overflow-hidden">
        <div className="wrap md:flex h-full flex-col justify-center items-start pt-9 md:pt-0 md:pb-[4vw]">
          <p className="eyebrow max-sm:text-xs">Car rental in Sri Lanka</p>
          <h1 className="hero-copy my-[1.4vw] max-md:my-4 max-w-[12em] md:max-w-[48%]">
            {first}
            {rest.length > 0 && (
              <>
                ,<br />
                <span className="relative inline-block text-deep">
                  {rest.join(",").trim()}
                  <svg
                    aria-hidden
                    viewBox="0 0 300 16"
                    preserveAspectRatio="none"
                    className="absolute left-0 -bottom-[.16em] w-full h-[.18em] fill-peach"
                  >
                    <path d="M0 14Q110 -9 295 7Q305 9 293 11Q163 4 5 16Z" />
                  </svg>
                </span>
              </>
            )}
          </h1>
          <p className="mt-5 md:mt-[1vw] max-w-sm md:w-[34vw] text-lg lg:text-[1.4rem] leading-snug">
            {s.intro}
          </p>
        </div>
        <div className="relative -z-10 w-full h-[64vw] -mt-3 md:mt-0 md:absolute md:inset-0 md:h-full">
          <Image
            preload
            src={s.hero}
            alt={s.name + " car rental"}
            fill
            sizes="(max-width: 767px) 195vw, 100vw"
            className="object-cover object-right md:object-center"
          />
        </div>
      </section>
      <Fleet catalog={c} home />
    </>
  );
}
