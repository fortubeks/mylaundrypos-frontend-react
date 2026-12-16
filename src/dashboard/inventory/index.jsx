import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiArchive,
  FiArrowDownLeft,
  FiArrowUpRight,
  FiBox,
  FiDownload,
  FiEdit2,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { RequestService } from "../../services";
import toast from "../../utils/Toast";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed";
const primaryClass = `${buttonClass} !bg-[#00A98B] !text-white !border-[#00A98B] hover:!bg-emerald-700`;
const units = [
  "piece",
  "kg",
  "g",
  "litre",
  "ml",
  "pack",
  "roll",
  "box",
  "pair",
];
const categories = [
  "Detergents & chemicals",
  "Packaging",
  "Hangers & tags",
  "Cleaning supplies",
  "Retail products",
  "Other",
];
const movementLabels = {
  opening: "Opening stock",
  received: "Stock received",
  used: "Stock used",
  wasted: "Wastage",
  adjustment: "Stock count",
  sale: "Retail sale",
  reclassified: "Reclassified",
};
const stockLabels = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
  archived: "Archived",
};
const number = (value) =>
  Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 3 });
const errorMessage = (error) =>
  Object.values(error?.response?.data?.errors || {})
    .flat()
    .join(" ") ||
  error?.response?.data?.message ||
  "Unable to complete this request. Please try again.";

function Field({ label, children, hint }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm text-gray-700">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

function Modal({ title, onClose, busy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      aria-labelledby="inventory-dialog-title"
      className="m-auto w-[min(94vw,620px)] max-h-[90vh] rounded-2xl p-0 shadow-xl backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between border-b px-5 py-4">
        <h2 id="inventory-dialog-title" className="font-semibold text-lg">
          {title}
        </h2>
        <button
          type="button"
          className={buttonClass}
          aria-label="Close dialog"
          disabled={busy}
          onClick={onClose}
        >
          <FiX />
        </button>
      </div>
      {children}
    </dialog>
  );
}

function ItemForm({ item, onClose, onSaved, currency, itemType }) {
  const [form, setForm] = useState(
    item || {
      item_type: itemType,
      selling_price: "",
      name: "",
      sku: "",
      barcode: "",
      category: itemType === "product" ? "Retail products" : categories[0],
      unit: itemType === "product" ? "piece" : "litre",
      opening_quantity: "0",
      unit_cost: "0",
      reorder_level: "0",
      reorder_quantity: "0",
      supplier: "",
      location: "",
      notes: "",
    },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const payload = Object.fromEntries(
      [
        "item_type",
        "name",
        "sku",
        "barcode",
        "category",
        "unit",
        "reorder_level",
        "reorder_quantity",
        "supplier",
        "location",
        "notes",
      ].map((key) => [
        key,
        form[key] || (key.startsWith("reorder_") ? 0 : null),
      ]),
    );
    payload.selling_price =
      form.item_type === "product" ? form.selling_price : null;
    if (!item)
      Object.assign(payload, {
        opening_quantity: form.opening_quantity,
        unit_cost: form.unit_cost,
      });
    try {
      if (item)
        await RequestService.put(`/inventory/items/${item.id}`, payload);
      else await RequestService.post("/inventory/items", payload);
      toast.success(item ? "Item updated" : "Item added");
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title={
        item
          ? "Edit item"
          : itemType === "product"
            ? "Add product"
            : "Add laundry supply"
      }
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={save} className="space-y-4 p-5">
        <Field
          label="Item classification"
          hint="Laundry Supplies are used internally. Products can be sold at POS. Changing classification moves the stock and its history to that section."
        >
          <select
            className={inputClass}
            value={form.item_type || itemType}
            onChange={(e) => change("item_type", e.target.value)}
          >
            <option value="supply">Laundry supply</option>
            <option value="product">Product for sale</option>
          </select>
        </Field>
        {form.item_type === "product" && (
          <Field label={`Selling price (${currency})`}>
            <input
              className={inputClass}
              type="number"
              required
              min="0"
              max="999999.99"
              step="0.01"
              value={form.selling_price ?? ""}
              onChange={(e) => change("selling_price", e.target.value)}
            />
          </Field>
        )}

        <Field label="Item name">
          <input
            autoFocus
            className={inputClass}
            required
            maxLength={255}
            placeholder="e.g. Liquid detergent"
            value={form.name}
            onChange={(e) => change("name", e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="SKU (optional)">
            <input
              className={inputClass}
              maxLength={80}
              value={form.sku || ""}
              onChange={(e) => change("sku", e.target.value)}
            />
          </Field>
          <Field
            label="Barcode (optional)"
            hint="Type or scan the product barcode."
          >
            <input
              className={inputClass}
              maxLength={100}
              value={form.barcode || ""}
              onChange={(e) => change("barcode", e.target.value)}
            />
          </Field>
          <Field label="Category">
            <input
              list="inventory-categories"
              className={inputClass}
              required
              maxLength={60}
              value={form.category}
              onChange={(e) => change("category", e.target.value)}
            />
            <datalist id="inventory-categories">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </Field>
          <Field
            label="Stock unit"
            hint={
              item
                ? "The unit stays fixed to preserve stock history."
                : "Use the same unit for every receipt, usage and count."
            }
          >
            <select
              className={inputClass}
              disabled={Boolean(item)}
              value={form.unit}
              onChange={(e) => change("unit", e.target.value)}
            >
              {units.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </Field>
          {!item && (
            <>
              <Field label="Opening stock">
                <input
                  className={inputClass}
                  type="number"
                  required
                  min="0"
                  max="999999.999"
                  step="0.001"
                  value={form.opening_quantity}
                  onChange={(e) => change("opening_quantity", e.target.value)}
                />
              </Field>
              <Field label={`Cost per ${form.unit} (${currency})`}>
                <input
                  className={inputClass}
                  type="number"
                  required
                  min="0"
                  max="999999.99"
                  step="0.0001"
                  value={form.unit_cost}
                  onChange={(e) => change("unit_cost", e.target.value)}
                />
              </Field>
            </>
          )}
          <Field
            label="Low-stock threshold"
            hint={`Show a warning at or below this quantity (${form.unit}).`}
          >
            <input
              className={inputClass}
              type="number"
              required
              min="0"
              max="999999.999"
              step="0.001"
              value={form.reorder_level}
              onChange={(e) => change("reorder_level", e.target.value)}
            />
          </Field>
          <Field label="Suggested reorder quantity">
            <input
              className={inputClass}
              type="number"
              required
              min="0"
              max="999999.999"
              step="0.001"
              value={form.reorder_quantity}
              onChange={(e) => change("reorder_quantity", e.target.value)}
            />
          </Field>
          <Field label="Supplier (optional)">
            <input
              className={inputClass}
              maxLength={255}
              value={form.supplier || ""}
              onChange={(e) => change("supplier", e.target.value)}
            />
          </Field>
          <Field label="Storage location (optional)">
            <input
              className={inputClass}
              maxLength={255}
              placeholder="e.g. Supply room, shelf A"
              value={form.location || ""}
              onChange={(e) => change("location", e.target.value)}
            />
          </Field>
        </div>
        <Field label="Notes (optional)">
          <textarea
            className={inputClass}
            rows={2}
            maxLength={2000}
            value={form.notes || ""}
            onChange={(e) => change("notes", e.target.value)}
          />
        </Field>
        {error && (
          <p
            role="alert"
            className="text-sm text-red-700 bg-red-50 rounded-lg p-3"
          >
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 border-t pt-4">
          <button
            type="button"
            className={buttonClass}
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button className={primaryClass} disabled={busy}>
            {busy
              ? "Saving…"
              : item
                ? "Save changes"
                : itemType === "product"
                  ? "Add product"
                  : "Add supply"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function MovementForm({ item, initialType, currency, onClose, onSaved }) {
  const [form, setForm] = useState({
    request_id: crypto.randomUUID(),
    type: initialType,
    quantity: "",
    unit_cost: item.unit_cost,
    supplier: item.supplier || "",
    reference: "",
    notes: "",
    order_id: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));
  const after =
    form.type === "adjustment"
      ? Number(form.quantity)
      : Number(item.quantity) +
        Number(form.quantity) * (form.type === "received" ? 1 : -1);
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await RequestService.post(`/inventory/items/${item.id}/movements`, {
        ...form,
        unit_cost: form.type === "received" ? form.unit_cost : null,
        order_id: form.order_id || null,
      });
      toast.success("Stock movement recorded");
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={`Record stock · ${item.name}`} busy={busy} onClose={onClose}>
      <form onSubmit={save} className="p-5 space-y-4">
        <div className="bg-gray-50 rounded-xl p-4 text-sm">
          Available stock{" "}
          <strong className="float-right">
            {number(item.quantity)} {item.unit}
          </strong>
        </div>
        <Field label="Movement type">
          <select
            className={inputClass}
            value={form.type}
            onChange={(e) => {
              change("type", e.target.value);
              change("quantity", "");
            }}
          >
            {Object.entries(movementLabels)
              .filter(
                ([key]) => !["opening", "sale", "reclassified"].includes(key),
              )
              .map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
          </select>
        </Field>
        <Field
          label={
            form.type === "adjustment"
              ? `Counted quantity (${item.unit})`
              : `Quantity (${item.unit})`
          }
          hint={
            form.type === "adjustment"
              ? "Enter the quantity physically counted. The difference is recorded in the activity log."
              : "Enter the amount received, used or wasted."
          }
        >
          <input
            autoFocus
            className={inputClass}
            type="number"
            required
            min={form.type === "adjustment" ? "0" : "0.001"}
            max={
              form.type === "used" || form.type === "wasted"
                ? item.quantity
                : "999999.999"
            }
            step="0.001"
            value={form.quantity}
            onChange={(e) => change("quantity", e.target.value)}
          />
        </Field>
        {form.type === "received" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label={`Cost per ${item.unit} (${currency})`}
              hint="Receipts update the weighted average stock cost."
            >
              <input
                className={inputClass}
                type="number"
                required
                min="0"
                max="999999.99"
                step="0.0001"
                value={form.unit_cost}
                onChange={(e) => change("unit_cost", e.target.value)}
              />
            </Field>
            <Field label="Supplier">
              <input
                className={inputClass}
                maxLength={255}
                value={form.supplier}
                onChange={(e) => change("supplier", e.target.value)}
              />
            </Field>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Reference (optional)">
            <input
              className={inputClass}
              placeholder="e.g. delivery note or invoice"
              maxLength={120}
              value={form.reference}
              onChange={(e) => change("reference", e.target.value)}
            />
          </Field>
          <Field label="Related order ID (optional)">
            <input
              className={inputClass}
              type="number"
              min="1"
              step="1"
              value={form.order_id}
              onChange={(e) => change("order_id", e.target.value)}
            />
          </Field>
        </div>
        <Field label="Reason / notes">
          <textarea
            className={inputClass}
            required
            rows={2}
            maxLength={2000}
            placeholder="Explain this stock change"
            value={form.notes}
            onChange={(e) => change("notes", e.target.value)}
          />
        </Field>
        {form.quantity !== "" && (
          <p
            className={`text-sm rounded-lg p-3 ${after < 0 ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}
          >
            Balance after this movement:{" "}
            <strong>
              {number(after)} {item.unit}
            </strong>
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="text-sm text-red-700 bg-red-50 rounded-lg p-3"
          >
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 border-t pt-4">
          <button
            type="button"
            className={buttonClass}
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button className={primaryClass} disabled={busy || after < 0}>
            {busy ? "Saving…" : "Record movement"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Pager({ data, page, onChange, busy }) {
  return (
    <div className="flex items-center justify-between gap-3 py-4 text-sm text-gray-500">
      <span>
        {data.total ? `${data.from}–${data.to} of ${data.total}` : "0 records"}
      </span>
      <div className="flex items-center gap-3">
        <button
          className={buttonClass}
          disabled={busy || page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Previous
        </button>
        <span>
          {page} / {data.last_page || 1}
        </span>
        <button
          className={buttonClass}
          disabled={busy || page >= (data.last_page || 1)}
          onClick={() => onChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default function Inventory({ itemType = "supply" }) {
  const isProduct = itemType === "product";
  const title = isProduct ? "Product Inventory" : "Laundry Supplies";
  const [tab, setTab] = useState("stock");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyFilter, setHistoryFilter] = useState({
    type: "",
    from: "",
    to: "",
    item_id: "",
    item_name: "",
  });
  const [stock, setStock] = useState({
    items: { data: [] },
    summary: {},
    categories: [],
    currency: "NGN",
  });
  const [history, setHistory] = useState({ data: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [modal, setModal] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [archiving, setArchiving] = useState(null);
  const saved = () => {
    setModal(null);
    setPage(1);
    setHistoryPage(1);
    setRefresh((value) => value + 1);
  };
  const money = (value) =>
    `${stock.currency} ${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const stockParams = useCallback(
    (currentPage = page, perPage = 20) => ({
      item_type: itemType,
      search: query,
      status,
      category,
      page: currentPage,
      per_page: perPage,
    }),
    [query, status, category, page, itemType],
  );
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const load = async () => {
      try {
        if (tab === "stock") {
          const res = await RequestService.getParam(
            "/inventory",
            stockParams(),
          );
          if (!cancelled) setStock(res.data.data);
        } else {
          const filters = {
            item_type: itemType,
            item_id: historyFilter.item_id,
            type: historyFilter.type,
            from: historyFilter.from,
            to: historyFilter.to,
          };
          const [res, overview] = await Promise.all([
            RequestService.getParam("/inventory/movements", {
              ...filters,
              page: historyPage,
            }),
            RequestService.getParam("/inventory", stockParams()),
          ]);
          if (!cancelled) {
            setHistory(res.data.data);
            setStock(overview.data.data);
          }
        }
      } catch (err) {
        if (!cancelled) setError(errorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [tab, stockParams, historyFilter, historyPage, refresh, itemType]);

  const showHistory = (item) => {
    setHistoryFilter({
      type: "",
      from: "",
      to: "",
      item_id: item.id,
      item_name: item.name,
    });
    setHistoryPage(1);
    setTab("activity");
  };
  const changeHistory = (key, value) => {
    setHistoryFilter((current) => ({ ...current, [key]: value }));
    setHistoryPage(1);
  };
  const archive = async (item) => {
    if (
      !window.confirm(
        `${item.is_active ? "Archive" : "Restore"} ${item.name}? Its stock history will be retained.`,
      )
    )
      return;
    setArchiving(item.id);
    try {
      await RequestService.put(`/inventory/items/${item.id}`, {
        ...item,
        is_active: !item.is_active,
      });
      toast.success(item.is_active ? "Item archived" : "Item restored");
      setPage(1);
      setRefresh((value) => value + 1);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setArchiving(null);
    }
  };
  const exportStock = async () => {
    setExporting(true);
    try {
      const rows = [
        [
          "Item",
          "SKU",
          "Barcode",
          "Category",
          "Unit",
          "Quantity",
          "Low-stock threshold",
          "Suggested reorder",
          "Selling price",
          "Average unit cost",
          "Stock value",
          "Currency",
          "Supplier",
          "Location",
          "Status",
        ],
      ];
      let exportPage = 1;
      let lastPage = 1;
      do {
        const res = await RequestService.getParam(
          "/inventory",
          stockParams(exportPage, 100),
        );
        const result = res.data.data;
        result.items.data.forEach((item) =>
          rows.push([
            item.name,
            item.sku,
            item.barcode,
            item.category,
            item.unit,
            item.quantity,
            item.reorder_level,
            item.reorder_quantity,
            item.selling_price ?? "",
            item.unit_cost,
            item.stock_value,
            result.currency,
            item.supplier,
            item.location,
            stockLabels[item.stock_status],
          ]),
        );
        lastPage = result.items.last_page;
        exportPage += 1;
      } while (exportPage <= lastPage);
      const cell = (value) => {
        let text = String(value ?? "");
        if (/^[\s]*[=+@-]/.test(text)) text = `'${text}`;
        return `"${text.replaceAll('"', '""')}"`;
      };
      const url = URL.createObjectURL(
        new Blob(
          ["\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n")],
          { type: "text/csv;charset=utf-8" },
        ),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `${itemType === "product" ? "products" : "laundry-supplies"}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <main className="h-full grow overflow-y-auto bg-white p-4 md:p-6 text-gray-900">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <FiBox className="text-emerald-600" />
            {title}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {isProduct
              ? "Manage products for sale, selling prices and retail stock."
              : "Keep laundry supplies stocked and account for every change."}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className={buttonClass}
            onClick={() => setRefresh((value) => value + 1)}
            disabled={loading}
            aria-label={`Refresh ${title}`}
          >
            <FiRefreshCw />
          </button>
          <button
            className={primaryClass}
            onClick={() => setModal({ type: "item" })}
          >
            <FiPlus />
            {isProduct ? "Add product" : "Add supply"}
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Active items", value: stock.summary.items || 0 },
          {
            label: "Low stock",
            value: stock.summary.low_stock || 0,
            status: "low_stock",
          },
          {
            label: "Out of stock",
            value: stock.summary.out_of_stock || 0,
            status: "out_of_stock",
          },
          {
            label: "Stock value",
            value: money(stock.summary.stock_value),
            hint: "At weighted average cost",
          },
        ].map((card) => (
          <button
            key={card.label}
            className={`text-left border rounded-xl p-4 ${card.status ? "hover:border-amber-400" : "border-gray-200"}`}
            onClick={() => {
              setStatus(card.status || "all");
              setPage(1);
              setTab("stock");
            }}
          >
            <span className="text-xs text-gray-500">{card.label}</span>
            <strong
              className={`block text-xl mt-2 ${card.status && card.value > 0 ? "text-amber-700" : "text-gray-900"}`}
            >
              {card.value}
            </strong>
            {card.hint && (
              <span className="block text-xs text-gray-400 mt-1">
                {card.hint}
              </span>
            )}
          </button>
        ))}
      </div>
      <div
        className="border-b flex gap-6 mb-4"
        role="tablist"
        aria-label={`${title} views`}
      >
        {[
          { key: "stock", label: "Stock overview" },
          { key: "activity", label: "Activity log" },
        ].map(({ key, label }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={`pb-3 text-sm font-medium border-b-2 ${tab === key ? "border-emerald-600 text-emerald-700" : "border-transparent text-gray-500"}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "stock" ? (
        <div className="flex flex-wrap gap-3 mb-4">
          <label className="relative flex-1 min-w-[220px]">
            <span className="sr-only">Search {title}</span>
            <FiSearch className="absolute left-3 top-3 text-gray-400" />
            <input
              className={`${inputClass} !pl-9`}
              placeholder="Search name, SKU, barcode or supplier"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="Stock status"
            className={`${inputClass} !w-auto`}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            {[["all", "All active items"], ...Object.entries(stockLabels)].map(
              ([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ),
            )}
          </select>
          <select
            aria-label="Category filter"
            className={`${inputClass} !w-auto max-w-full`}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {[
              ...new Set([
                ...stock.categories,
                ...(category ? [category] : []),
              ]),
            ].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <button
            className={buttonClass}
            onClick={exportStock}
            disabled={exporting || loading}
          >
            <FiDownload />
            {exporting ? "Exporting…" : "Export CSV"}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3 mb-4 items-end">
          {historyFilter.item_id && (
            <button
              className={buttonClass}
              onClick={() => {
                setHistoryFilter((current) => ({
                  ...current,
                  item_id: "",
                  item_name: "",
                }));
                setHistoryPage(1);
              }}
            >
              {historyFilter.item_name}
              <FiX />
            </button>
          )}
          <Field label="Movement">
            <select
              className={inputClass}
              value={historyFilter.type}
              onChange={(e) => changeHistory("type", e.target.value)}
            >
              <option value="">All movements</option>
              {Object.entries(movementLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="From">
            <input
              className={inputClass}
              type="date"
              value={historyFilter.from}
              max={historyFilter.to || undefined}
              onChange={(e) => changeHistory("from", e.target.value)}
            />
          </Field>
          <Field label="To">
            <input
              className={inputClass}
              type="date"
              value={historyFilter.to}
              min={historyFilter.from || undefined}
              onChange={(e) => changeHistory("to", e.target.value)}
            />
          </Field>
        </div>
      )}
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          {error}
          <button
            className={`${buttonClass} ml-3`}
            onClick={() => setRefresh((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      ) : loading ? (
        <div role="status" className="text-sm text-gray-500 p-12 text-center">
          Loading inventory…
        </div>
      ) : tab === "stock" ? (
        <>
          {!stock.items.data.length ? (
            <div className="border border-dashed rounded-xl text-center py-14 px-4">
              <FiBox className="mx-auto text-3xl text-gray-300 mb-3" />
              <h2 className="font-semibold">
                {query || category || status !== "all"
                  ? "No items match these filters"
                  : isProduct
                    ? "Add your first product for sale"
                    : "Start with your laundry supplies"}
              </h2>
              <p className="text-sm text-gray-500 mt-2 mb-4">
                Track detergent, chemicals, hangers, bags and packaging in one
                place.
              </p>
              <button
                className={primaryClass}
                onClick={() => setModal({ type: "item" })}
              >
                <FiPlus />
                {isProduct ? "Add product" : "Add supply"}
              </button>
            </div>
          ) : (
            <div className="border rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="bg-gray-50 text-xs text-gray-500">
                  <tr>
                    {[
                      "Item",
                      "On hand",
                      "Stock level",
                      "Unit cost / value",
                      "Supplier & location",
                      "Actions",
                    ].map((label) => (
                      <th key={label} className="px-4 py-3 font-medium">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {stock.items.data.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-4">
                        <button
                          className="font-semibold hover:text-emerald-700 text-left"
                          onClick={() => showHistory(item)}
                        >
                          {item.name}
                        </button>
                        <p className="text-xs text-gray-500 mt-1">
                          {item.sku ? `${item.sku} · ` : ""}
                          {item.category}
                        </p>
                        {isProduct && (
                          <p className="text-xs text-emerald-700 mt-1">
                            Selling price: {money(item.selling_price)}
                          </p>
                        )}
                        {item.barcode && (
                          <p className="text-xs text-gray-400 mt-1">
                            Barcode: {item.barcode}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <strong>{number(item.quantity)}</strong>
                        <span className="text-gray-500 ml-1">{item.unit}</span>
                        <p className="text-xs text-gray-400 mt-1">
                          Reorder: {number(item.reorder_quantity)} {item.unit}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`text-xs rounded-full px-2 py-1 ${item.stock_status === "in_stock" ? "bg-emerald-50 text-emerald-700" : item.stock_status === "archived" ? "bg-gray-100 text-gray-500" : "bg-amber-50 text-amber-800"}`}
                        >
                          {stockLabels[item.stock_status]}
                        </span>
                        <p className="text-xs text-gray-400 mt-2">
                          Threshold: {number(item.reorder_level)} {item.unit}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        {money(item.unit_cost)}
                        <p className="text-xs text-gray-500 mt-1">
                          Value: {money(item.stock_value)}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        {item.supplier || "—"}
                        <p className="text-xs text-gray-500 mt-1">
                          {item.location || "No location"}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-1.5">
                          {item.is_active && (
                            <>
                              <button
                                className={buttonClass}
                                onClick={() =>
                                  setModal({
                                    type: "movement",
                                    item,
                                    initialType: "received",
                                  })
                                }
                              >
                                <FiArrowDownLeft />
                                Receive
                              </button>
                              <button
                                className={buttonClass}
                                onClick={() =>
                                  setModal({
                                    type: "movement",
                                    item,
                                    initialType: "used",
                                  })
                                }
                              >
                                Use / count
                              </button>
                            </>
                          )}
                          <button
                            className={buttonClass}
                            onClick={() => setModal({ type: "item", item })}
                            aria-label={`Edit ${item.name}`}
                          >
                            <FiEdit2 />
                          </button>
                          <button
                            className={buttonClass}
                            onClick={() => archive(item)}
                            disabled={
                              archiving !== null ||
                              (item.is_active && Number(item.quantity) > 0)
                            }
                            title={
                              item.is_active && Number(item.quantity) > 0
                                ? "Clear stock before archiving"
                                : item.is_active
                                  ? "Archive item"
                                  : "Restore item"
                            }
                            aria-label={`${item.is_active ? "Archive" : "Restore"} ${item.name}`}
                          >
                            {item.is_active ? <FiArchive /> : <FiRefreshCw />}
                          </button>
                        </div>
                        <button
                          className="text-xs text-emerald-700 mt-2 hover:underline"
                          onClick={() => showHistory(item)}
                        >
                          View history
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager
            data={stock.items}
            page={page}
            onChange={setPage}
            busy={loading}
          />
        </>
      ) : (
        <>
          {!history.data.length ? (
            <div className="border border-dashed rounded-xl p-12 text-center text-sm text-gray-500">
              No stock movements found. Receipts, usage, wastage and stock
              counts appear here.
            </div>
          ) : (
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs text-gray-500">
                  <tr>
                    {[
                      "Date & staff",
                      "Item",
                      "Movement",
                      "Change",
                      "Balance",
                      "Notes & reference",
                    ].map((label) => (
                      <th
                        key={label}
                        className="px-4 py-3 whitespace-nowrap font-medium"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {history.data.map((movement) => (
                    <tr key={movement.id}>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {new Date(movement.created_at).toLocaleString()}
                        <p className="text-xs text-gray-500 mt-1">
                          {movement.user?.name || "Former staff member"}
                        </p>
                      </td>
                      <td className="px-4 py-4 font-medium">
                        {movement.item?.name}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {movementLabels[movement.type]}
                      </td>
                      <td
                        className={`px-4 py-4 whitespace-nowrap font-medium ${Number(movement.quantity) > 0 ? "text-emerald-700" : "text-orange-700"}`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {Number(movement.quantity) > 0 ? (
                            <FiArrowDownLeft />
                          ) : (
                            <FiArrowUpRight />
                          )}
                          {Number(movement.quantity) > 0 ? "+" : ""}
                          {number(movement.quantity)} {movement.item?.unit}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {number(movement.quantity_before)} →{" "}
                        {number(movement.quantity_after)}
                      </td>
                      <td className="px-4 py-4 min-w-[180px] max-w-xs">
                        <p className="whitespace-pre-wrap break-words">
                          {movement.notes}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {[
                            movement.reference,
                            movement.supplier,
                            movement.order_id
                              ? `Order #${movement.order_id}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager
            data={history}
            page={historyPage}
            onChange={setHistoryPage}
            busy={loading}
          />
        </>
      )}
      {modal?.type === "item" && (
        <ItemForm
          item={modal.item}
          currency={stock.currency}
          itemType={itemType}
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
      {modal?.type === "movement" && (
        <MovementForm
          item={modal.item}
          initialType={modal.initialType}
          currency={stock.currency}
          onClose={() => setModal(null)}
          onSaved={saved}
        />
      )}
    </main>
  );
}
