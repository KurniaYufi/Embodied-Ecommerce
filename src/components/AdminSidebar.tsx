"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions/logout";
import BrandMark from "./BrandMark";
import Drawer from "./Drawer";
import {
  CardIcon,
  ExternalIcon,
  HangerIcon,
  HomeIcon,
  LogoutIcon,
  MailIcon,
  MenuIcon,
  PhotoIcon,
  ReceiptIcon,
  TagIcon,
  TruckIcon,
} from "./Icons";

const GROUPS = [
  {
    label: "Daily work",
    items: [
      { label: "Home", href: "/dashboard", icon: HomeIcon },
      { label: "Orders", href: "/seller/transactions", icon: ReceiptIcon },
      { label: "Messages", href: "/seller/messages", icon: MailIcon },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { label: "Products", href: "/seller/products", icon: HangerIcon },
      { label: "Categories", href: "/seller/categories", icon: TagIcon },
    ],
  },
  {
    label: "Store settings",
    items: [
      { label: "Website", href: "/seller/website", icon: PhotoIcon },
      { label: "Shipping", href: "/seller/shipping", icon: TruckIcon },
      { label: "Payment methods", href: "/seller/payment-methods", icon: CardIcon },
    ],
  },
];

const LINK = "flex items-center gap-3 px-3 py-2.5 text-sm transition-colors";

type Props = {
  userName: string;
  userEmail: string;
  /** Orders waiting for the shop: payments to confirm and parcels to ship. */
  ordersToDo: number;
};

export default function AdminSidebar({ userName, userEmail, ordersToDo }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const nav = (
    <nav aria-label="Admin" className="space-y-6 p-4">
      {GROUPS.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-2 text-xs text-muted">{group.label}</p>
          <ul className="space-y-0.5">
            {group.items.map(({ label, href, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={`${LINK} ${active ? "bg-ink text-paper" : "text-ink-soft hover:bg-sunken hover:text-ink"}`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {label}
                    {href === "/seller/transactions" && ordersToDo > 0 && (
                      <span className="ml-auto min-w-6 rounded-full bg-warning-soft px-2 py-0.5 text-center text-xs font-medium text-warning tabular-nums">
                        {ordersToDo}
                        <span className="sr-only"> to do</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const account = (
    <>
      <p className="truncate px-3 text-sm font-medium">{userName}</p>
      <p className="truncate px-3 text-xs text-muted">{userEmail}</p>
      <div className="mt-2">
        <a href="/" target="_blank" className={`${LINK} text-ink-soft hover:bg-sunken hover:text-ink`}>
          <ExternalIcon className="h-5 w-5 shrink-0" />
          View store
        </a>
        <form action={logoutAction}>
          <button type="submit" className={`${LINK} w-full text-ink-soft hover:bg-sunken hover:text-ink`}>
            <LogoutIcon className="h-5 w-5 shrink-0" />
            Log out
          </button>
        </form>
      </div>
    </>
  );

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper px-4 py-2 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="icon-btn -ml-2">
          <MenuIcon />
          {ordersToDo > 0 && <span aria-hidden className="absolute top-2 right-1.5 h-2 w-2 rounded-full bg-danger" />}
        </button>
        <Link href="/dashboard" aria-label="Embodied admin home">
          <BrandMark className="h-5" />
        </Link>
        <span aria-hidden className="w-8" />
      </header>
      <Drawer open={open} onClose={close} title="Menu" side="left" widthClass="w-[84%] max-w-xs" footer={<div className="-mx-2">{account}</div>}>
        {nav}
      </Drawer>

      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <Link href="/dashboard" aria-label="Embodied admin home" className="self-start px-7 pt-7 pb-3">
          <BrandMark className="h-5" />
        </Link>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <div className="border-t border-line p-4">{account}</div>
      </aside>
    </>
  );
}
