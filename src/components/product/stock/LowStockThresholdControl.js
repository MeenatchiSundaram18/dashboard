"use client";

import { useContext, useEffect, useState } from "react";
import { Input } from "reactstrap";
import { useTranslation } from "@/app/i18n/client";
import I18NextContext from "@/helper/i18NextContext";
import { LOW_STOCK_THRESHOLD_PRESETS } from "@/utils/stock/stockConstants";
import { useLowStockThreshold } from "@/utils/stock/useLowStockThreshold";

const LowStockThresholdControl = ({ className = "", onChange }) => {
  const { i18Lang } = useContext(I18NextContext);
  const { t } = useTranslation(i18Lang, "common");
  const { threshold, setThreshold, presets } = useLowStockThreshold();
  const [inputValue, setInputValue] = useState(String(threshold));

  useEffect(() => {
    setInputValue(String(threshold));
  }, [threshold]);

  const applyThreshold = (value) => {
    setThreshold(value);
    onChange?.(value);
  };

  const handleSelectChange = (event) => {
    const value = Number(event.target.value);
    if (!Number.isNaN(value)) applyThreshold(value);
  };

  const handleInputChange = (event) => {
    setInputValue(event.target.value);
  };

  const handleInputBlur = () => {
    applyThreshold(inputValue);
  };

  const handleInputKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      applyThreshold(inputValue);
    }
  };

  const presetOptions = presets.length ? presets : LOW_STOCK_THRESHOLD_PRESETS;
  const selectValue = presetOptions.includes(threshold) ? String(threshold) : "custom";

  return (
    <div className={`d-flex flex-wrap align-items-center gap-2 low-stock-threshold-control ${className}`}>
      <span className="small text-muted text-nowrap">{t("LowStockThreshold")}</span>
      <Input
        type="select"
        bsSize="sm"
        value={selectValue}
        onChange={handleSelectChange}
        style={{ maxWidth: 100, minWidth: 80 }}
        aria-label={t("LowStockThreshold")}
      >
        {presetOptions.map((preset) => (
          <option key={preset} value={preset}>
            ≤ {preset}
          </option>
        ))}
        <option value="custom">{t("Custom")}</option>
      </Input>
      <Input
        type="number"
        bsSize="sm"
        min={1}
        max={999}
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        onKeyDown={handleInputKeyDown}
        style={{ maxWidth: 88, minWidth: 72 }}
        aria-label={t("LowStockThresholdValue")}
      />
    </div>
  );
};

export default LowStockThresholdControl;
