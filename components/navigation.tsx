"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { Button } from "./ui/button";
import { Brand } from "./brand";
export function Navigation({
  name,
  pages,
}: {
  name: string;
  pages: Record<string, string>;
}) {
  const path = usePathname();
  const [open, set] = useState(false);
  return (
    <header className="relative z-20 bg-background">
      <div className="wrap flex items-center justify-between gap-1 sm:gap-3 h-18 lg:h-21">
        <Brand name={name} />
        <nav
          className={
            (open ? "flex" : "hidden") +
            " absolute top-full left-0 w-full flex-col gap-5 bg-background p-6 shadow-lg lg:static lg:flex lg:w-auto lg:flex-row lg:gap-8 lg:p-0 lg:shadow-none xl:gap-10"
          }
        >
          {Object.entries(pages).map(([url, text]) => (
            <Link
              key={url}
              onClick={() => set(false)}
              href={url}
              aria-current={path === url ? "page" : undefined}
              className="relative text-lg font-semibold hover:text-deep aria-[current]:after:absolute aria-[current]:after:-bottom-1 aria-[current]:after:left-0 aria-[current]:after:w-6 aria-[current]:after:h-[3px] aria-[current]:after:bg-peach"
            >
              {text}
            </Link>
          ))}
        </nav>
        <Button
          nativeButton={false}
          render={<Link href={path === "/" ? "#search" : "/vehicles#search"} />}
          variant="secondary"
          className="ml-auto max-sm:[&_svg]:hidden max-sm:px-2 h-11 gap-2 px-3 lg:ml-0 lg:px-6"
          onClick={() => set(false)}
        >
          Book now <ArrowUpRight />
        </Button>
        <Button
          className="lg:hidden"
          variant="ghost"
          size="icon"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>
    </header>
  );
}
