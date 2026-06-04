"use client";

import { useEffect, useState } from "react";
import { Button, Input } from "reactstrap";
import { RiCheckLine } from "react-icons/ri";
import {
  useProductVariantStocksCreateMutation,
  useProductVariantStocksUpdateMutation,
} from "@/utils/graphql/generated/hooks";
import { ToastNotification } from "@/utils/customFunctions/ToastNotification";
import { buildStocksInput } from "@/utils/stock/stockHelpers";

const StockQuantityEditor = ({ row, defaultWarehouseId, onSaved }) => {
  const [value, setValue] = useState(row.quantity ?? 0);
  const [updateStock, { loading: updating }] = useProductVariantStocksUpdateMutation();
  const [createStock, { loading: creating }] = useProductVariantStocksCreateMutation();

  useEffect(() => {
    setValue(row.quantity ?? 0);
  }, [row.quantity, row.variantId]);

  const handleSave = async (event) => {
    event.stopPropagation();
    const quantity = Math.max(0, Number.parseInt(value, 10) || 0);
    const stocksInput = buildStocksInput(
      row.stocks?.length ? row : { ...row, warehouseId: defaultWarehouseId },
      quantity,
    );

    if (!stocksInput[0]?.warehouse) {
      ToastNotification("error", "No warehouse available to update stock.");
      return;
    }

    try {
      const hasExistingStock = row.stocks?.length > 0;
      const response = hasExistingStock
        ? await updateStock({ variables: { variantId: row.variantId, stocks: stocksInput } })
        : await createStock({ variables: { variantId: row.variantId, stocks: stocksInput } });

      const errors = hasExistingStock
        ? response.data?.productVariantStocksUpdate?.errors
        : response.data?.productVariantStocksCreate?.errors;

      if (errors?.length) {
        ToastNotification("error", errors[0]?.message || "Failed to update stock.");
        return;
      }

      ToastNotification("success", "Stock updated successfully.");
      onSaved?.();
    } catch {
      ToastNotification("error", "Failed to update stock.");
    }
  };

  return (
    <div className="d-flex align-items-center gap-1" onClick={(event) => event.stopPropagation()}>
      <Input
        bsSize="sm"
        type="number"
        min={0}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        style={{ width: 80 }}
      />
      <Button
        size="sm"
        color="primary"
        className="p-1"
        disabled={updating || creating}
        onClick={handleSave}
        title="Save quantity"
      >
        <RiCheckLine size={16} />
      </Button>
    </div>
  );
};

export default StockQuantityEditor;
