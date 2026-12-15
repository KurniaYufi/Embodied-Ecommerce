import ShippingSettingsForm from "@/components/admin/ShippingSettingsForm";
import { hasRajaOngkirKey } from "@/lib/rajaongkir";
import { getShippingMode, getShippingSettings } from "@/lib/shipping";

export default async function SellerShippingPage() {
  const settings = await getShippingSettings();
  const mode = await getShippingMode(settings);

  return (
    <div>
      <h1 className="font-serif text-3xl">Shipping</h1>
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
