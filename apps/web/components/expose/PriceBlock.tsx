import type { ExposeModel } from "@/lib/expose/model";

/** Price with label (and "per month" for rentals). */
export function PriceBlock({ model, showLabel = true }: { model: ExposeModel; showLabel?: boolean }) {
  if (!model.price) return null;
  return (
    <div className="xp-price">
      {showLabel ? <span className="xp-price-label">{model.priceLabel}</span> : null}
      <span className="xp-price-value">{model.price}</span>
      {model.priceSuffix ? <span className="xp-price-suffix">{model.priceSuffix}</span> : null}
    </div>
  );
}
