import Link from "next/link";
export function Brand({ name }: { name: string }) {
  const [first, ...rest] = name.split(" ");
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-1 sm:gap-2 text-xl sm:text-2xl lg:text-[1.8rem] font-extrabold tracking-tight leading-none"
    >
      <svg aria-hidden viewBox="0 0 64 48" className="w-9 sm:w-12 lg:w-14">
        <circle cx="42" cy="14" r="12" className="fill-peach" />
        <path
          className="fill-current"
          d="M0 32 21 7l14 16 9-6 20 15-19-7-10 5-15-12Z"
        />
        <path className="fill-ocean" d="M6 46Q46 34 23 28Q60 33 31 46Z" />
      </svg>
      <span className="break-words">
        {first}
        <span className="text-ocean">
          {rest.length ? " " + rest.join(" ") : ""}
        </span>
      </span>
    </Link>
  );
}
