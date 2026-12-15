"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveSiteContent, uploadSitePhoto } from "@/app/actions/content";
import { ChevronDownIcon, ExternalIcon, PhotoIcon, PlusIcon, TrashIcon } from "@/components/Icons";
import TextField from "@/components/TextField";
import { useToast } from "@/contexts/ToastContext";
import { PHOTO_TYPES } from "@/lib/productForm";
import type { ContentKey, PolicyContent, SiteContent } from "@/lib/siteContent";
import { Switch } from "./ui";
import { uploadPhoto } from "./uploadPhoto";

const TABS = [
  { id: "home", label: "Home page", href: "/" },
  { id: "about", label: "About Us", href: "/about" },
  { id: "findUs", label: "Find Us", href: "/find-us" },
  { id: "shippingInfo", label: "Shipping", href: "/shipping-information" },
  { id: "terms", label: "Terms", href: "/terms-and-conditions" },
  { id: "returnsInfo", label: "Returns", href: "/returns-and-exchanges" },
  { id: "help", label: "Sizing and contact", href: "/help" },
] as const;

/** One card with its own Save button, so a change in one part never waits for another. */
function SectionCard<K extends ContentKey>({
  section,
  title,
  text,
  initial,
  children,
}: {
  section: K;
  title: string;
  text: string;
  initial: SiteContent[K];
  children: (value: SiteContent[K], set: (update: (value: SiteContent[K]) => SiteContent[K]) => void) => React.ReactNode;
}) {
  const router = useRouter();
  const { show } = useToast();
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const changed = JSON.stringify(value) !== JSON.stringify(saved);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await saveSiteContent(section, value);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setSaved(value);
      show(`${title} saved. Your website is updated.`);
      router.refresh();
    } catch {
      setError("Couldn't save. Please check your internet connection and try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="card p-5 sm:p-6">
      <h2 className="text-base font-medium">{title}</h2>
      <p className="mt-1 text-sm text-muted">{text}</p>
      <div className="mt-5 space-y-5">{children(value, setValue)}</div>
      {error && (
        <p role="alert" className="alert alert-danger mt-5">
          {error}
        </p>
      )}
      <div className="mt-6 flex items-center gap-4 border-t border-line pt-5">
        <button type="submit" disabled={pending || !changed} className="btn btn-primary btn-sm">
          {pending ? "Saving…" : "Save changes"}
        </button>
        {changed && !pending && <span className="text-sm text-warning">Not saved yet</span>}
      </div>
    </form>
  );
}

function PhotoField({
  label,
  hint,
  value,
  onChange,
  shape = "aspect-[4/5] w-28",
  optional = false,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (url: string) => void;
  shape?: string;
  optional?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = async (file: File) => {
    setUploading(true);
    setError(null);
    const result = await uploadPhoto(file, uploadSitePhoto);
    if (result.success) onChange(result.url);
    else setError(result.error);
    setUploading(false);
  };

  return (
    <div>
      <p className="label">{label}</p>
      <div className="flex flex-wrap items-center gap-4">
        <div className={`${shape} shrink-0 overflow-hidden bg-sunken`}>
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview
            <img src={value} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-subtle">
              <PhotoIcon className="h-7 w-7" />
            </span>
          )}
        </div>
        <div className="min-w-0">
          <label className="btn btn-quiet btn-sm cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
            {uploading ? "Uploading…" : value ? "Change" : "Choose"}
            <span className="sr-only"> {label}</span>
            <input
              type="file"
              accept={PHOTO_TYPES.join(",")}
              disabled={uploading}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) choose(file);
              }}
            />
          </label>
          {optional && value && (
            <button type="button" onClick={() => onChange("")} className="link mt-2 block text-sm">
              Remove
            </button>
          )}
        </div>
      </div>
      {hint && <p className="field-hint">{hint}</p>}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

function TextArea({ label, hint, value, rows = 6, onChange }: { label: string; hint?: string; value: string; rows?: number; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} className="input" />
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

/** Rows that can be added, removed and put in another order. */
function ItemList<T>({
  items,
  name,
  max,
  empty,
  addLabel,
  onChange,
  children,
}: {
  items: T[];
  /** Singular, e.g. "banner". */
  name: string;
  max: number;
  empty: T;
  addLabel: string;
  onChange: (update: (items: T[]) => T[]) => void;
  children: (item: T, set: (patch: T) => void, index: number) => React.ReactNode;
}) {
  // Stable keys, so a row keeps its own upload state when the order changes.
  const [keys, setKeys] = useState(() => items.map((_, i) => i));
  const [nextKey, setNextKey] = useState(items.length);
  const swap = <V,>(list: V[], a: number, b: number) => {
    const next = [...list];
    [next[a], next[b]] = [next[b], next[a]];
    return next;
  };
  const move = (from: number, to: number) => {
    onChange((list) => swap(list, from, to));
    setKeys((list) => swap(list, from, to));
  };
  const remove = (index: number) => {
    onChange((list) => list.filter((_, i) => i !== index));
    setKeys((list) => list.filter((_, i) => i !== index));
  };

  return (
    <div>
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li key={keys[index]} className="flex flex-col-reverse gap-x-3 border border-line bg-paper p-4 sm:flex-row">
            <div className="min-w-0 flex-1">{children(item, (next) => onChange((list) => list.map((old, i) => (i === index ? next : old))), index)}</div>
            <div className="-my-1 -mr-2 flex shrink-0 self-end sm:flex-col sm:self-auto">
              <button
                type="button"
                onClick={() => move(index, index - 1)}
                disabled={index === 0}
                aria-label={`Move ${name} ${index + 1} up`}
                title="Move up"
                className="icon-btn disabled:opacity-25"
              >
                <ChevronDownIcon className="h-4 w-4 rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => move(index, index + 1)}
                disabled={index === items.length - 1}
                aria-label={`Move ${name} ${index + 1} down`}
                title="Move down"
                className="icon-btn disabled:opacity-25"
              >
                <ChevronDownIcon className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => remove(index)} aria-label={`Remove ${name} ${index + 1}`} title="Remove" className="icon-btn text-danger">
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      {items.length < max && (
        <button
          type="button"
          onClick={() => {
            onChange((list) => [...list, empty]);
            setKeys((list) => [...list, nextKey]);
            setNextKey((key) => key + 1);
          }}
          className="btn btn-quiet btn-sm mt-3"
        >
          <PlusIcon className="h-4 w-4" /> {addLabel}
        </button>
      )}
    </div>
  );
}

type HeaderPhotos = { headerDesktop: string; headerMobile: string };

function TopPhotos({ value, onChange }: { value: HeaderPhotos; onChange: (photos: Partial<HeaderPhotos>) => void }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <PhotoField
        label="Top photo for computers"
        hint="Wide, best at 2400 x 1280 pixels"
        shape="aspect-[15/8] w-36"
        value={value.headerDesktop}
        onChange={(headerDesktop) => onChange({ headerDesktop })}
      />
      <PhotoField
        label="Top photo for phones (optional)"
        hint="Almost square, best at 1200 x 1330 pixels"
        shape="aspect-[9/10] w-20"
        optional
        value={value.headerMobile}
        onChange={(headerMobile) => onChange({ headerMobile })}
      />
    </div>
  );
}

const POLICY_PAGES = [
  { section: "shippingInfo", title: "Shipping Information" },
  { section: "terms", title: "Terms and Conditions" },
  { section: "returnsInfo", title: "Returns and Exchanges" },
] as const;

type PolicyKey = (typeof POLICY_PAGES)[number]["section"];

function PolicyCard({ section, title, initial }: { section: PolicyKey; title: string; initial: PolicyContent }) {
  return (
    <SectionCard<PolicyKey> section={section} title={title} text="The parts are numbered automatically in this order." initial={initial}>
      {(value, set) => (
        <>
          <TopPhotos value={value} onChange={(photos) => set((v) => ({ ...v, ...photos }))} />
          <TextField label="Greeting" maxLength={100} value={value.greeting} onChange={(e) => set((v) => ({ ...v, greeting: e.target.value }))} />
          <TextArea label="Introduction" rows={3} value={value.intro} onChange={(intro) => set((v) => ({ ...v, intro }))} />
          <div>
            <p className="label">Parts</p>
            <p className="mb-3 text-[13px] text-muted">Start a line with &ldquo;- &rdquo; to show it as a bullet point.</p>
            <ItemList
              items={value.sections}
              name="part"
              max={20}
              empty={{ title: "", body: "" }}
              addLabel="Add part"
              onChange={(update) => set((v) => ({ ...v, sections: update(v.sections) }))}
            >
              {(part, setPart, index) => (
                <div className="space-y-4">
                  <TextField label={`Title of part ${index + 1}`} maxLength={100} value={part.title} onChange={(e) => setPart({ ...part, title: e.target.value })} />
                  <TextArea label="Text" rows={5} value={part.body} onChange={(body) => setPart({ ...part, body })} />
                </div>
              )}
            </ItemList>
          </div>
          <TextArea label="Closing text" rows={4} hint={PARAGRAPH_HINT} value={value.closing} onChange={(closing) => set((v) => ({ ...v, closing }))} />
          <TextArea label="Sign-off" rows={2} value={value.signOff} onChange={(signOff) => set((v) => ({ ...v, signOff }))} />
        </>
      )}
    </SectionCard>
  );
}

const PARAGRAPH_HINT = "Leave an empty line to start a new paragraph.";

export default function WebsiteManager({ content }: { content: SiteContent }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("home");
  const current = TABS.find((t) => t.id === tab)!;

  return (
    <div className="mt-6">
      <div className="flex items-end justify-between gap-4 border-b border-line">
        <div role="tablist" aria-label="Website pages" className="flex gap-6 overflow-x-auto [scrollbar-width:none]">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={t.id === tab}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`border-b-2 py-3 text-sm whitespace-nowrap ${
                t.id === tab ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <a href={current.href} target="_blank" className="hidden items-center gap-1.5 py-3 text-sm text-muted hover:text-ink sm:inline-flex">
          <ExternalIcon className="h-4 w-4" /> View page
        </a>
      </div>

      {/* Hidden tabs stay mounted, so text that isn't saved yet isn't lost when switching. */}
      <div role="tabpanel" id="panel-home" aria-labelledby="tab-home" hidden={tab !== "home"} className="mt-5 space-y-5">
        <SectionCard section="announcement" title="Announcement bar" text="The thin line at the very top of your website." initial={content.announcement}>
          {(value, set) => (
            <>
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm">Show the announcement bar</p>
                <Switch checked={value.enabled} onChange={(enabled) => set((v) => ({ ...v, enabled }))} label="Show the announcement bar" />
              </div>
              <TextField label="Text" maxLength={120} value={value.text} onChange={(e) => set((v) => ({ ...v, text: e.target.value }))} />
              <TextField
                label="Shorter text for phones"
                maxLength={60}
                value={value.shortText}
                onChange={(e) => set((v) => ({ ...v, shortText: e.target.value }))}
              />
              <TextField
                label="Link text"
                maxLength={30}
                value={value.linkLabel}
                onChange={(e) => set((v) => ({ ...v, linkLabel: e.target.value }))}
                hint="Opens all products. Leave empty for no link."
              />
            </>
          )}
        </SectionCard>

        <SectionCard section="hero" title="Banner photos" text="The large photos that slide at the top of the home page." initial={content.hero}>
          {(value, set) => (
            <ItemList
              items={value.slides}
              name="banner"
              max={8}
              empty={{ desktop: "", mobile: "", tone: "dark" as const }}
              addLabel="Add banner"
              onChange={(update) => set((v) => ({ slides: update(v.slides) }))}
            >
              {(slide, setSlide, index) => (
                <div className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <PhotoField
                      label="Photo for computers"
                      hint="Wide, best at 2400 x 1500 pixels"
                      shape="aspect-[8/5] w-36"
                      value={slide.desktop}
                      onChange={(desktop) => setSlide({ ...slide, desktop })}
                    />
                    <PhotoField
                      label="Photo for phones (optional)"
                      hint="Tall, best at 1200 x 1800 pixels"
                      shape="aspect-[2/3] w-16"
                      optional
                      value={slide.mobile}
                      onChange={(mobile) => setSlide({ ...slide, mobile })}
                    />
                  </div>
                  <fieldset>
                    <legend className="label">Is this photo dark or light?</legend>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                      {(
                        [
                          ["dark", "Dark, show white menu and buttons"],
                          ["light", "Light, show black menu and buttons"],
                        ] as const
                      ).map(([tone, label]) => (
                        <label key={tone} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`banner-tone-${index}`}
                            checked={slide.tone === tone}
                            onChange={() => setSlide({ ...slide, tone })}
                            className="h-4 w-4 accent-ink"
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
              )}
            </ItemList>
          )}
        </SectionCard>

        <SectionCard section="ticker" title="Moving text" text="The line of text that moves below the banner. Remove every line to hide it." initial={content.ticker}>
          {(value, set) => (
            <ItemList items={value.items} name="line" max={12} empty="" addLabel="Add line" onChange={(update) => set((v) => ({ items: update(v.items) }))}>
              {(item, setItem, index) => (
                <input
                  type="text"
                  aria-label={`Line ${index + 1}`}
                  maxLength={60}
                  value={item}
                  onChange={(e) => setItem(e.target.value)}
                  className="input"
                />
              )}
            </ItemList>
          )}
        </SectionCard>

        <SectionCard section="lookbook" title="Lookbook" text="Styled photos with a caption. Remove every photo to hide this part." initial={content.lookbook}>
          {(value, set) => (
            <ItemList
              items={value.items}
              name="photo"
              max={8}
              empty={{ image: "", caption: "" }}
              addLabel="Add photo"
              onChange={(update) => set((v) => ({ items: update(v.items) }))}
            >
              {(item, setItem) => (
                <div className="grid gap-5 sm:grid-cols-2">
                  <PhotoField label="Photo" hint="Upright photos look best" value={item.image} onChange={(image) => setItem({ ...item, image })} />
                  <TextField label="Caption" maxLength={100} value={item.caption} onChange={(e) => setItem({ ...item, caption: e.target.value })} />
                </div>
              )}
            </ItemList>
          )}
        </SectionCard>
      </div>

      <div role="tabpanel" id="panel-about" aria-labelledby="tab-about" hidden={tab !== "about"} className="mt-5">
        <SectionCard section="about" title="About Us page" text="The story of your brand." initial={content.about}>
          {(value, set) => (
            <>
              <TopPhotos value={value} onChange={(photos) => set((v) => ({ ...v, ...photos }))} />
              <TextArea label="First sentence (shown larger)" rows={3} value={value.intro} onChange={(intro) => set((v) => ({ ...v, intro }))} />
              <TextArea label="Your story" rows={9} hint={PARAGRAPH_HINT} value={value.story} onChange={(story) => set((v) => ({ ...v, story }))} />
              <div>
                <p className="label">Photos below the text</p>
                <p className="mb-3 text-[13px] text-muted">Three photos make one row.</p>
                <ItemList
                  items={value.photos}
                  name="photo"
                  max={9}
                  empty={{ image: "", alt: "" }}
                  addLabel="Add photo"
                  onChange={(update) => set((v) => ({ ...v, photos: update(v.photos) }))}
                >
                  {(photo, setPhoto) => (
                    <div className="grid gap-5 sm:grid-cols-2">
                      <PhotoField label="Photo" hint="Upright photos look best" shape="aspect-[2/3] w-20" value={photo.image} onChange={(image) => setPhoto({ ...photo, image })} />
                      <TextField
                        label="What is in the photo?"
                        maxLength={200}
                        value={photo.alt}
                        onChange={(e) => setPhoto({ ...photo, alt: e.target.value })}
                        hint="Not visible. Read aloud to blind visitors and used by Google."
                      />
                    </div>
                  )}
                </ItemList>
              </div>
            </>
          )}
        </SectionCard>
      </div>

      <div role="tabpanel" id="panel-findUs" aria-labelledby="tab-findUs" hidden={tab !== "findUs"} className="mt-5">
        <SectionCard section="findUs" title="Find Us page" text="Where customers can find and reach you. Anything you leave empty is not shown." initial={content.findUs}>
          {(value, set) => {
            const field = (key: "email" | "whatsapp" | "instagram" | "tiktok" | "mapsUrl") => ({
              value: value[key],
              onChange: (e: React.ChangeEvent<HTMLInputElement>) => set((v) => ({ ...v, [key]: e.target.value })),
            });
            return (
              <>
                <TopPhotos value={value} onChange={(photos) => set((v) => ({ ...v, ...photos }))} />
                <TextArea label="Introduction" rows={3} value={value.intro} onChange={(intro) => set((v) => ({ ...v, intro }))} />
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField label="Instagram username" {...field("instagram")} />
                  <TextField label="TikTok username" {...field("tiktok")} />
                  <TextField label="WhatsApp number" inputMode="tel" {...field("whatsapp")} />
                  <TextField label="Email" inputMode="email" {...field("email")} />
                </div>
                <TextArea label="Store address" rows={3} value={value.address} onChange={(address) => set((v) => ({ ...v, address }))} />
                <TextField label="Google Maps link to the store" inputMode="url" {...field("mapsUrl")} />
              </>
            );
          }}
        </SectionCard>
      </div>

      {POLICY_PAGES.map(({ section, title }) => (
        <div key={section} role="tabpanel" id={`panel-${section}`} aria-labelledby={`tab-${section}`} hidden={tab !== section} className="mt-5">
          <PolicyCard section={section} title={title} initial={content[section]} />
        </div>
      ))}

      <div role="tabpanel" id="panel-help" aria-labelledby="tab-help" hidden={tab !== "help"} className="mt-5 space-y-5">
        <p className="alert alert-success">
          The size tables come from your products. To change one, open{" "}
          <Link href="/seller/products" className="font-medium underline underline-offset-4">
            Products
          </Link>
          , click the pencil and go to &ldquo;Size chart&rdquo;.
        </p>
        <SectionCard section="help" title="Sizing and contact" text="Short texts on the Help and Contact pages." initial={content.help}>
          {(value, set) => (
            <>
              <TextArea label="Sizing Guide, text above the tables" rows={3} value={value.sizing} onChange={(sizing) => set((v) => ({ ...v, sizing }))} />
              <TextArea label="Contact, text above the form" rows={3} value={value.contact} onChange={(contact) => set((v) => ({ ...v, contact }))} />
            </>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
