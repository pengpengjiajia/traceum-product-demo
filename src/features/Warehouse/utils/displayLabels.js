const WAREHOUSE_DETAIL_LABEL_KEYS = Object.freeze({
  日期: "warehouse.detail.date",
  价格: "warehouse.detail.price",
  历史日期: "warehouse.detail.historicalDate",
  历史价格: "warehouse.detail.historicalPrice",
  开始日期: "warehouse.detail.startDate",
  开始使用: "warehouse.detail.startUse",
  开始落灰: "warehouse.detail.dustStartDate",
  告别日期: "warehouse.detail.farewellDate",
  作曲家: "warehouse.detail.composer",
  什么年代: "warehouse.detail.era",
  购买动机: "warehouse.detail.purchaseMotivation",
  阅读动机: "warehouse.detail.readingMotivation",
  核心收获: "warehouse.detail.coreTakeaway",
  搭配场景: "warehouse.detail.pairingScenario",
  旧物: "warehouse.detail.oldItem",
  接替: "warehouse.detail.successor",
  自定义: "warehouse.detail.custom",
  模板: "warehouse.detail.template",
});

const STATUS_LABEL_KEYS = Object.freeze({
  正在使用: "warehouse.detail.statusInUse",
  冷落期: "warehouse.detail.statusDusty",
  告别: "warehouse.detail.statusFarewell",
});

const STATUS_HINT_KEYS = Object.freeze({
  正在使用: "warehouse.detail.statusInUseHint",
  冷落期: "warehouse.detail.statusDustyHint",
  告别: "warehouse.detail.statusFarewellHint",
});

const normalizeLabel = (label) => String(label ?? "").trim();

export function getWarehouseDetailLabel(label, t) {
  const normalized = normalizeLabel(label);
  const key = WAREHOUSE_DETAIL_LABEL_KEYS[normalized];
  return key ? t(key, normalized) : normalized;
}

export function getWarehouseStatusLabel(status, t) {
  const normalized = normalizeLabel(status);
  const key = STATUS_LABEL_KEYS[normalized];
  return key ? t(key, normalized) : normalized;
}

export function getWarehouseStatusHint(status, t) {
  const normalized = normalizeLabel(status);
  const key = STATUS_HINT_KEYS[normalized];
  return key ? t(key, "") : "";
}
