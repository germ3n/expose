import type { RegionCode, RegionConfig } from "../types";

/**
 * Region configuration used by the mock API and as a fallback in the template.
 * The real rule set per region is still an open decision (todo.md A); the texts
 * below are neutral placeholders, not legal advice.
 */
const notes = {
  de: "Alle Angaben ohne Gewähr. Irrtum und Zwischenverkauf vorbehalten. Die Angaben zum Energieausweis entsprechen den gesetzlichen Vorgaben. Die Provision ist im Erfolgsfall fällig.",
  en: "All information is provided without guarantee. Errors and prior sale excepted. Energy information is provided as required by law. The commission is due upon success.",
  es: "Toda la información se facilita sin garantía. Salvo error u omisión y venta previa. Los datos de eficiencia energética se indican conforme a la normativa. La comisión se devenga en caso de éxito.",
};

const common = {
  optional_fields: [
    "area_plot",
    "bedrooms",
    "bathrooms",
    "floor",
    "condition",
    "heating",
    "features",
    "additional_costs",
    "service_charge",
    "available_from",
    "extra",
  ],
  legal_notes: notes,
};

const base = [
  "title",
  "property_type",
  "marketing_type",
  "price",
  "area_living",
  "rooms",
  "address.street",
  "address.zip",
  "address.city",
];

export const REGION_CONFIGS: Record<RegionCode, RegionConfig> = {
  DE: {
    code: "DE",
    currency: "EUR",
    area_unit: "sqm",
    required_fields: [
      ...base,
      "year_built",
      "energy.certificate_type",
      "energy.value",
      "energy.carrier",
      "energy.class",
      "commission",
    ],
    energy_classes: ["A+", "A", "B", "C", "D", "E", "F", "G", "H"],
    ...common,
  },
  ES: {
    code: "ES",
    currency: "EUR",
    area_unit: "sqm",
    required_fields: [...base, "energy.class", "commission"],
    energy_classes: ["A", "B", "C", "D", "E", "F", "G"],
    ...common,
  },
  GB: {
    code: "GB",
    currency: "GBP",
    area_unit: "sqft",
    required_fields: [...base, "energy.class"],
    energy_classes: ["A", "B", "C", "D", "E", "F", "G"],
    ...common,
  },
  US: {
    code: "US",
    currency: "USD",
    area_unit: "sqft",
    required_fields: base,
    energy_classes: [],
    ...common,
    optional_fields: [...common.optional_fields],
  },
  AU: {
    code: "AU",
    currency: "AUD",
    area_unit: "sqm",
    required_fields: base,
    energy_classes: [],
    ...common,
  },
};

export function regionConfigFor(code: RegionCode | undefined): RegionConfig {
  return REGION_CONFIGS[code ?? "DE"] ?? REGION_CONFIGS.DE;
}
