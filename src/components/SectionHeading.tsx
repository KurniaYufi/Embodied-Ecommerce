import Link from "next/link";
import { ArrowRightIcon } from "./Icons";

export default function SectionHeading({
  id,
  eyebrow,
  title,
  action,
  centered = false,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  action?: { label: string; href: string };
  /** Centered, small-caps title for editorial sections; put any action link below the content. */
  centered?: boolean;
}) {
  if (centered) {
    return (
      <div className="text-center">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 id={id} className="mt-3 font-serif text-2xl font-medium tracking-[0.16em] uppercase sm:text-[28px]">
          {title}
        </h2>
      </div>
    );
  }

  return (
    <div className="flex items-end justify-between gap-6">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 id={id} className="display mt-3 text-4xl sm:text-5xl">
          {title}
        </h2>
      </div>
      {action && (
        <Link
          href={action.href}
          className="group inline-flex shrink-0 items-center gap-2 pb-1 text-[12px] font-medium tracking-[0.14em] text-ink uppercase"
        >
          <span className="link">{action.label}</span>
          <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}
