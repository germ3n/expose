import type { Brand } from "@/lib/expose/model";

/** Broker logo, or company/name as text when there is no logo. */
export function BrokerMark({ brand, inverse }: { brand: Brand; inverse?: boolean }) {
  void inverse;
  if (brand.logoUrl) {
     
    return <img className="xp-logo-sm" src={brand.logoUrl} alt={brand.company ?? ""} crossOrigin="anonymous" draggable={false} />;
  }
  const text = brand.company || brand.name;
  return text ? <span className="xp-h" style={{ fontSize: "11pt" }}>{text}</span> : null;
}
