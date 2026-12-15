import { Fragment } from "react";
import type { PolicyContent } from "@/lib/siteContent";
import { toParagraphs } from "@/lib/siteContent";
import PageHero from "./PageHero";

const EMAIL = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/;

/** Plain text in which email addresses can be clicked. */
function Text({ children }: { children: string }) {
  return children.split(EMAIL).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={`mailto:${part}`} className="link font-medium text-ink">
        {part}
      </a>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/** Lines that start with "- " become bullets; a blank line starts a new paragraph. */
function Body({ text }: { text: string }) {
  return toParagraphs(text).map((block, i) => {
    const lines = block.split("\n").map((line) => line.trim());
    if (lines.every((line) => line.startsWith("- "))) {
      return (
        <ul key={i} className="list-disc space-y-1 pl-5 marker:text-subtle">
          {lines.map((line, j) => (
            <li key={j} className="pl-1">
              <Text>{line.slice(2)}</Text>
            </li>
          ))}
        </ul>
      );
    }
    return (
      <p key={i} className="whitespace-pre-line">
        <Text>{block}</Text>
      </p>
    );
  });
}

export default function PolicyPage({ title, content }: { title: string; content: PolicyContent }) {
  return (
    <>
      <PageHero title={title} desktop={content.headerDesktop} mobile={content.headerMobile} />
      <div className="container-page max-w-3xl pt-10 lg:pt-14">
        <div className="text-center">
          {content.greeting && <p className="eyebrow">{content.greeting}</p>}
          <p className="mt-3 font-serif text-2xl leading-snug text-balance sm:text-3xl">{content.intro}</p>
        </div>

        <ol className="mt-8 lg:mt-10">
          {content.sections.map((section, i) => (
            <li key={i} className="border-t border-line py-5">
              <h2 className="font-serif text-2xl leading-snug">
                {i + 1}. {section.title}
              </h2>
              <div className="mt-2 space-y-2 text-[15px] leading-normal text-ink-soft sm:text-base sm:leading-normal">
                <Body text={section.body} />
              </div>
            </li>
          ))}
        </ol>

        <div className="border-t border-line pt-6 text-center text-[15px] leading-normal text-balance text-ink-soft sm:text-base sm:leading-normal">
          <div className="space-y-2">
            <Body text={content.closing} />
          </div>
          {content.signOff && <p className="mt-4 font-serif text-2xl leading-snug whitespace-pre-line text-ink italic">{content.signOff}</p>}
        </div>
      </div>
    </>
  );
}
