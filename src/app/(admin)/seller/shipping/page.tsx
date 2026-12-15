import type { Metadata } from "next";
import ShippingSettingsForm from "@/components/admin/ShippingSettingsForm";
import { PageHeader } from "@/components/admin/ui";
import { hasRajaOngkirKey } from "@/lib/rajaongkir";
import { getShippingMode, getShippingSettings } from "@/lib/shipping";

export const metadata: Metadata = { title: "Shipping" };

export default async function SellerShippingPage() {
  const settings = await getShippingSettings();
  const mode = await getShippingMode(settings);

  return (
    <div>
      <PageHeader title="Shipping" description="What customers pay for delivery." />
      <ShippingSettingsForm
        mode={mode}
        hasApiKey={hasRajaOngkirKey()}
        initial={
          settings && {
            enabled: settings.enabled,
            origin: settings.originId && settings.originLabel ? { id: settings.originId, label: settings.originLabel } : null,
            couriers: settings.couriers,
            defaultWeight: settings.defaultWeight,
            fallbackRate: settings.fallbackRate,
            fallbackRates: settings.fallbackRates as Record<string, number>,
          }
        }
      />
    </div>
  );
}
