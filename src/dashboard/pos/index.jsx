import ReceivingBank from "../ReceivingBank";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiBox,
  FiCheckCircle,
  FiPlus,
  FiPrinter,
  FiRefreshCw,
  FiSearch,
  FiShoppingCart,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import { RequestService } from "../../services";
import toast from "../../utils/Toast";
import { printPosReceipt } from "./receipt";

const inputClass =
  "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-50";
const buttonClass =
  "inline-flex items-center justify-center gap-2 border border-gray-200 rounded-lg px-3 py-2 text-sm font-medium bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed";
const primaryClass = `${buttonClass} !bg-[#00A98B] !text-white !border-[#00A98B] hover:!bg-emerald-700`;
const errorMessage = (error) =>
  Object.values(error?.response?.data?.errors || {})
    .flat()
    .join(" ") ||
  error?.response?.data?.message ||
  error?.message ||
  "Unable to complete this request.";
const keyFor = (item) => `${item.type}:${item.id}`;
const lineCents = (item) =>
  Math.floor(
    (Math.round(Number(item.price) * 100) *
      Math.round(Number(item.quantity || 0) * 1000) +
      500) /
      1000,
  );
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const nameFor = (customer) =>
  `${customer.first_name} ${customer.last_name || ""}`.trim();

function Receipt({ checkout, onClose }) {
  const money = (value) =>
    `${checkout.currency} ${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return (
    <section
      className="border border-emerald-200 bg-emerald-50 rounded-xl p-5 mb-5"
      aria-label="Checkout receipt"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-emerald-900 flex items-center gap-2">
            <FiCheckCircle />
            {checkout.receipt_number}
          </h2>
          <p className="text-sm text-emerald-800 mt-1">
            {checkout.customer_name} ·{" "}
            {new Date(checkout.created_at).toLocaleString()}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className={buttonClass}
            onClick={() => {
              try {
                printPosReceipt(checkout);
              } catch (error) {
                toast.error(error.message);
              }
            }}
          >
            <FiPrinter />
            Print receipt
          </button>
          <button
            className={buttonClass}
            aria-label="Close receipt"
            onClick={onClose}
          >
            <FiX />
          </button>
        </div>
      </div>
      <div className="overflow-x-auto mt-4">
        <table className="w-full text-sm text-left">
          <thead>
            <tr>
              {["Item", "Quantity", "Price", "Amount"].map((label) => (
                <th key={label} className="py-2 pr-4">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {checkout.lines.map((line) => (
              <tr key={line.id} className="border-t border-emerald-100">
                <td className="py-2 pr-4">
                  {line.name}
                  <span className="block text-xs text-gray-500">
                    {line.type === "service"
                      ? "Laundry service"
                      : "Retail product"}
                  </span>
                </td>
                <td className="pr-4 whitespace-nowrap">
                  {Number(line.quantity)} {line.unit}
                </td>
                <td className="pr-4 whitespace-nowrap">
                  {money(line.unit_price)}
                </td>
                <td className="whitespace-nowrap">{money(line.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 border-t border-emerald-200 mt-3 pt-3 text-sm">
        {[
          ["Total", checkout.total_amount],
          ["Paid at checkout", checkout.amount_paid],
          [
            "Balance at checkout",
            Number(checkout.total_amount) - Number(checkout.amount_paid),
          ],
          ["Change", checkout.change_given],
        ].map(([label, value]) => (
          <div key={label}>
            <span className="text-emerald-800">{label}</span>
            <strong className="block mt-1">{money(value)}</strong>
          </div>
        ))}
      </div>
      {checkout.order_id && (
        <Link
          className="inline-block text-sm font-medium text-emerald-800 underline mt-4"
          to={`/dashboard/orders/update-order/${checkout.order_id}`}
        >
          Open laundry order #{checkout.order_id}
        </Link>
      )}
    </section>
  );
}

function History({ onReceipt }) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [dates, setDates] = useState({ from: "", to: "" });
  const [data, setData] = useState({ data: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    RequestService.getParam("/pos/checkouts", { search: query, page, ...dates })
      .then((res) => {
        if (!cancelled) setData(res.data.data);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, page, dates]);
  const open = async (id) => {
    setOpening(id);
    try {
      const res = await RequestService.get(`/pos/checkouts/${id}`);
      onReceipt(res.data.data);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setOpening(null);
    }
  };
  return (
    <>
      <div className="flex flex-wrap gap-3 items-end mb-4">
        <label className="flex-1 min-w-[200px] text-sm">
          Search receipts
          <input
            className={`${inputClass} mt-1`}
            placeholder="Receipt number or customer"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {["from", "to"].map((field) => (
          <label key={field} className="text-sm capitalize">
            {field}
            <input
              className={`${inputClass} mt-1`}
              type="date"
              value={dates[field]}
              min={field === "to" ? dates.from || undefined : undefined}
              max={field === "from" ? dates.to || undefined : undefined}
              onChange={(e) => {
                setDates((current) => ({
                  ...current,
                  [field]: e.target.value,
                }));
                setPage(1);
              }}
            />
          </label>
        ))}
      </div>
      {error ? (
        <p role="alert" className="text-red-700 p-5 bg-red-50 rounded-lg">
          {error}
        </p>
      ) : loading ? (
        <p role="status" className="py-12 text-center text-gray-500">
          Loading checkouts…
        </p>
      ) : !data.data.length ? (
        <p className="py-12 border border-dashed rounded-xl text-center text-gray-500">
          No checkouts found.
        </p>
      ) : (
        <div className="overflow-x-auto border rounded-xl">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-gray-50">
              <tr>
                {[
                  "Receipt",
                  "Customer",
                  "Date / cashier",
                  "Total",
                  "Paid at checkout",
                  "Laundry order",
                  "",
                ].map((label) => (
                  <th key={label} className="p-3 font-medium text-gray-500">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.data.map((checkout) => (
                <tr key={checkout.id}>
                  <td className="p-3 font-medium">{checkout.receipt_number}</td>
                  <td className="p-3">{checkout.customer_name}</td>
                  <td className="p-3">
                    {new Date(checkout.created_at).toLocaleString()}
                    <span className="block text-xs text-gray-500">
                      {checkout.user?.name || "Former staff member"}
                    </span>
                  </td>
                  <td className="p-3">
                    {checkout.currency}{" "}
                    {Number(checkout.total_amount).toLocaleString()}
                  </td>
                  <td className="p-3">
                    {checkout.currency}{" "}
                    {Number(checkout.amount_paid).toLocaleString()}
                  </td>
                  <td className="p-3">
                    {checkout.order_id
                      ? `#${checkout.order_id}`
                      : "Retail only"}
                  </td>
                  <td className="p-3">
                    <button
                      className={buttonClass}
                      disabled={opening !== null}
                      onClick={() => open(checkout.id)}
                    >
                      {opening === checkout.id ? "Opening…" : "View receipt"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex justify-between items-center py-4 text-sm text-gray-500">
        <span>{data.total || 0} checkouts</span>
        <div className="flex items-center gap-3">
          <button
            className={buttonClass}
            disabled={loading || page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          {page} / {data.last_page || 1}
          <button
            className={buttonClass}
            disabled={loading || page >= (data.last_page || 1)}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </>
  );
}

export default function PointOfSale() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("checkout");
  const [type, setType] = useState("product");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [catalog, setCatalog] = useState({
    items: { data: [] },
    currency: "NGN",
    business_complete: true,
  });
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [version, setVersion] = useState(0);
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customers, setCustomers] = useState([]);
  const [customerError, setCustomerError] = useState("");
  const [newCustomer, setNewCustomer] = useState({
    first_name: "",
    last_name: "",
    phone: "",
  });
  const [creating, setCreating] = useState(false);
  const [orderDate, setOrderDate] = useState(today);
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [bank, setBank] = useState("");
  const [method, setMethod] = useState("cash");
  const [amountInput, setAmountInput] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [retryPayload, setRetryPayload] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const requestInFlight = useRef(false);
  const mainRef = useRef(null);
  const locked = busy || retryPayload !== null;
  const totalCents = cart.reduce((sum, item) => sum + lineCents(item), 0);
  const retailCents = cart
    .filter((item) => item.type === "product")
    .reduce((sum, item) => sum + lineCents(item), 0);
  const hasServices = cart.some((item) => item.type === "service");
  const tenderedText =
    amountInput === null ? (totalCents / 100).toFixed(2) : amountInput;
  const tenderedCents = Math.round(Number(tenderedText || 0) * 100);
  const invalidQuantity = cart.some(
    (item) =>
      !Number.isFinite(Number(item.quantity)) ||
      Number(item.quantity) <= 0 ||
      Number(item.quantity) > 999999.999 ||
      (item.whole_quantity && !Number.isInteger(Number(item.quantity))) ||
      (item.type === "product" && Number(item.quantity) > Number(item.stock)),
  );
  const invalidPayment =
    (method === "bank_transfer" && !bank) ||
    tenderedText === "" ||
    !Number.isFinite(Number(tenderedText)) ||
    tenderedCents < retailCents ||
    (method !== "cash" && tenderedCents > totalCents);
  const money = (value) =>
    `${catalog.currency} ${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setCatalogError("");
    RequestService.getParam("/pos/catalog", { type, search: query, page })
      .then((res) => {
        if (!cancelled) setCatalog(res.data.data);
      })
      .catch((err) => {
        if (!cancelled) setCatalogError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [type, query, page, version]);
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      RequestService.getParam("/pos/customers", { search: customerSearch })
        .then((res) => {
          if (!cancelled) {
            setCustomers(res.data.data || []);
            setCustomerError("");
          }
        })
        .catch((err) => {
          if (!cancelled) setCustomerError(errorMessage(err));
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [customerSearch]);

  const add = (item) => {
    if (locked) return;
    const currentLine = cart.find((row) => keyFor(row) === keyFor(item));
    if (
      item.type === "product" &&
      Number(currentLine?.quantity || 0) + 1 > Number(item.stock)
    ) {
      toast.error("There is not enough stock for that quantity.");
      return;
    }
    if (cart.length >= 100 && !currentLine) {
      toast.error("A cart can contain up to 100 different items.");
      return;
    }
    setCart((current) => {
      const existing = current.find((row) => keyFor(row) === keyFor(item));
      const next = Number(existing?.quantity || 0) + 1;
      if (item.type === "product" && next > Number(item.stock)) {
        return current;
      }
      if (current.length >= 100 && !existing) {
        return current;
      }
      return existing
        ? current.map((row) =>
            keyFor(row) === keyFor(item) ? { ...row, quantity: next } : row,
          )
        : [...current, { ...item, quantity: 1 }];
    });
    setError("");
  };
  const scan = async (event) => {
    if (event.key !== "Enter" || type !== "product" || !search.trim() || locked)
      return;
    event.preventDefault();
    try {
      const res = await RequestService.getParam("/pos/catalog", {
        type: "product",
        search: search.trim(),
      });
      const match = res.data.data.items.data.find(
        (item) => item.barcode === search.trim() || item.sku === search.trim(),
      );
      if (match) {
        add(match);
        setSearch("");
      } else
        toast.error("No product with that exact barcode or SKU was found.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const createCustomer = async (event) => {
    event.preventDefault();
    setCreating(true);
    setCustomerError("");
    try {
      const res = await RequestService.post("/customers", newCustomer);
      setCustomer(res.data.data);
      setNewCustomer({ first_name: "", last_name: "", phone: "" });
      toast.success("Customer added");
    } catch (err) {
      setCustomerError(errorMessage(err));
    } finally {
      setCreating(false);
    }
  };
  const refreshCart = async () => {
    setRefreshing(true);
    setError("");
    try {
      const refreshed = await Promise.all(
        cart.map(async (row) => {
          const res = await RequestService.getParam("/pos/catalog", {
            type: row.type,
            id: row.id,
          });
          const latest = res.data.data.items.data.find(
            (item) => item.id === row.id,
          );
          if (!latest)
            throw new Error(
              `${row.name} is no longer available. Remove it from the cart.`,
            );
          return { ...latest, quantity: row.quantity };
        }),
      );
      setCart(refreshed);
      setVersion((value) => value + 1);
      toast.success("Cart prices and stock refreshed");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setRefreshing(false);
    }
  };
  const complete = async () => {
    if (requestInFlight.current) return;
    if (
      !retryPayload &&
      (!cart.length ||
        invalidQuantity ||
        invalidPayment ||
        (hasServices && !customer) ||
        !orderDate ||
        (dueDate && dueDate < orderDate))
    )
      return;
    const payload = retryPayload || {
      request_id: crypto.randomUUID(),
      customer_id: customer?.id || null,
      order_date: orderDate,
      due_date: hasServices ? dueDate || null : null,
      notes: notes.trim() || null,
      expected_total: (totalCents / 100).toFixed(2),
      lines: cart.map((item) => ({
        type: item.type,
        id: item.id,
        quantity: String(item.quantity),
      })),
      payment: { method, amount: tenderedText, collection_account_id: method === "bank_transfer" ? bank : undefined },
    };
    requestInFlight.current = true;
    setBusy(true);
    setRetryPayload(payload);
    setError("");
    try {
      const res = await RequestService.post("/pos/checkouts", payload);
      setReceipt(res.data.data);
      setBank("");
      setMethod("cash");
      setCart([]);
      setCustomer(null);
      setAmountInput(null);
      setNotes("");
      setDueDate("");
      setRetryPayload(null);
      setVersion((value) => value + 1);
      toast.success("Checkout completed");
      mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const status = err?.response?.status;
      if (status >= 400 && status < 500 && status !== 409) {
        setRetryPayload(null);
        setError(errorMessage(err));
        if (err.response?.data?.error_code === "FREE_ORDER_LIMIT_REACHED") {
          toast.error(err.response.data.message);
          navigate("/dashboard/pricing");
        }
      } else {
        setError(
          `${errorMessage(err)} The checkout may already be recorded. Retry this same checkout to recover its receipt, or check Checkout history before starting another sale.`,
        );
      }
    } finally {
      requestInFlight.current = false;
      setBusy(false);
    }
  };
  const clearCart = () => {
    if (window.confirm("Clear this cart?")) {
      setBank("");
      setMethod("cash");
      setCart([]);
      setAmountInput(null);
      setError("");
    }
  };

  return (
    <main
      ref={mainRef}
      className="h-full grow overflow-y-auto p-4 md:p-6 bg-white text-gray-900"
    >
      <div className="flex flex-wrap justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <FiShoppingCart className="text-emerald-600" />
            Point of Sale
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Laundry services and retail products in one checkout.
          </p>
        </div>
        <Link className={buttonClass} to="/dashboard/product-inventory">
          <FiBox />
          Product Inventory
        </Link>
      </div>
      <div
        className="border-b flex gap-6 mb-5"
        role="tablist"
        aria-label="Point of Sale views"
      >
        {[
          ["checkout", "New checkout"],
          ["history", "Checkout history"],
        ].map(([value, label]) => (
          <button
            role="tab"
            key={value}
            aria-selected={tab === value}
            className={`pb-3 text-sm font-medium border-b-2 ${tab === value ? "border-emerald-600 text-emerald-700" : "border-transparent text-gray-500"}`}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {receipt && (
        <Receipt checkout={receipt} onClose={() => setReceipt(null)} />
      )}
      {tab === "history" ? (
        <History
          onReceipt={(checkout) => {
            setReceipt(checkout);
            mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      ) : (
        <>
          {!catalog.business_complete && (
            <p className="mb-4 bg-amber-50 text-amber-900 p-4 rounded-lg text-sm">
              Complete your business information in{" "}
              <Link className="underline" to="/dashboard/settings">
                Settings
              </Link>{" "}
              before checkout.
            </p>
          )}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <section className="xl:col-span-7 min-w-0" aria-label="POS catalog">
              <div className="flex gap-2 mb-3">
                {[
                  ["product", "Retail products"],
                  ["service", "Laundry services"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    className={type === value ? primaryClass : buttonClass}
                    onClick={() => {
                      setType(value);
                      setPage(1);
                      setSearch("");
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="relative block mb-4">
                <span className="sr-only">Search catalog</span>
                <FiSearch className="absolute top-3 left-3 text-gray-400" />
                <input
                  className={`${inputClass} !pl-9`}
                  value={search}
                  placeholder={
                    type === "product"
                      ? "Search products or scan a barcode"
                      : "Search laundry services"
                  }
                  onKeyDown={scan}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              {catalogError ? (
                <p
                  role="alert"
                  className="bg-red-50 text-red-700 rounded-lg p-4 text-sm"
                >
                  {catalogError}
                  <button
                    className={`${buttonClass} ml-2`}
                    onClick={() => setVersion((value) => value + 1)}
                  >
                    Retry
                  </button>
                </p>
              ) : loading ? (
                <p role="status" className="py-12 text-center text-gray-500">
                  Loading catalog…
                </p>
              ) : !catalog.items.data.length ? (
                <div className="border border-dashed rounded-xl p-10 text-center text-sm text-gray-500">
                  No {type === "product" ? "products" : "services"} found.
                  <Link
                    className="block text-emerald-700 underline mt-3"
                    to={
                      type === "product"
                        ? "/dashboard/product-inventory"
                        : "/dashboard/service-items"
                    }
                  >
                    Manage{" "}
                    {type === "product"
                      ? "products and stock"
                      : "laundry services"}
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3">
                  {catalog.items.data.map((item) => (
                    <button
                      key={keyFor(item)}
                      className="text-left p-4 rounded-xl border border-gray-200 hover:border-emerald-500 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={
                        locked ||
                        (item.type === "product" && Number(item.stock) <= 0)
                      }
                      onClick={() => add(item)}
                    >
                      <span className="font-semibold text-sm block">
                        {item.name}
                      </span>
                      <span className="text-sm text-emerald-700 block mt-3">
                        {money(item.price)} / {item.unit}
                      </span>
                      <span className="text-xs text-gray-500 block mt-2">
                        {item.type === "product"
                          ? `${Number(item.stock)} ${item.unit} in stock${item.sku ? ` · ${item.sku}` : ""}`
                          : item.whole_quantity
                            ? "Per item"
                            : "Charged by weight"}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <div className="flex justify-between items-center py-4 text-sm text-gray-500">
                <span>
                  {catalog.items.total || 0}{" "}
                  {type === "product" ? "products" : "services"}
                </span>
                <div className="flex gap-2">
                  <button
                    className={buttonClass}
                    disabled={loading || page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <button
                    className={buttonClass}
                    disabled={loading || page >= (catalog.items.last_page || 1)}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
            <section
              className="xl:col-span-5 border rounded-xl min-w-0"
              aria-label="Checkout cart"
            >
              <div className="px-4 py-3 border-b flex justify-between items-center">
                <h2 className="font-semibold">Cart · {cart.length} items</h2>
                <div className="flex gap-2">
                  <button
                    className={buttonClass}
                    title="Refresh prices and stock"
                    aria-label="Refresh cart prices and stock"
                    disabled={locked || refreshing || !cart.length}
                    onClick={refreshCart}
                  >
                    <FiRefreshCw />
                  </button>
                  <button
                    className={buttonClass}
                    disabled={locked || !cart.length}
                    onClick={clearCart}
                  >
                    Clear
                  </button>
                </div>
              </div>
              {!cart.length ? (
                <p className="p-8 text-sm text-gray-500 text-center">
                  Select services or products to start a checkout.
                </p>
              ) : (
                <div className="divide-y">
                  {cart.map((item) => (
                    <div key={keyFor(item)} className="p-4">
                      <div className="flex justify-between gap-3">
                        <div className="min-w-0">
                          <strong className="text-sm break-words">
                            {item.name}
                          </strong>
                          <span className="block text-xs text-gray-500 mt-1">
                            {item.type === "product"
                              ? "Retail product"
                              : "Laundry service"}{" "}
                            · {money(item.price)} / {item.unit}
                          </span>
                        </div>
                        <button
                          className={`${buttonClass} shrink-0`}
                          aria-label={`Remove ${item.name}`}
                          disabled={locked}
                          onClick={() =>
                            setCart((current) =>
                              current.filter(
                                (row) => keyFor(row) !== keyFor(item),
                              ),
                            )
                          }
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <label className="text-xs text-gray-500">
                          Quantity ({item.unit})
                          <input
                            className={`${inputClass} mt-1 !w-28`}
                            type="number"
                            min={item.whole_quantity ? "1" : "0.001"}
                            max={
                              item.type === "product"
                                ? item.stock
                                : "999999.999"
                            }
                            step={item.whole_quantity ? "1" : "0.001"}
                            disabled={locked}
                            value={item.quantity}
                            onChange={(e) =>
                              setCart((current) =>
                                current.map((row) =>
                                  keyFor(row) === keyFor(item)
                                    ? { ...row, quantity: e.target.value }
                                    : row,
                                ),
                              )
                            }
                          />
                        </label>
                        <strong className="text-sm">
                          {money(lineCents(item) / 100)}
                        </strong>
                      </div>
                      {item.type === "product" &&
                        Number(item.quantity) > Number(item.stock) && (
                          <p className="text-xs text-red-700 mt-2">
                            Only {Number(item.stock)} {item.unit} available.
                          </p>
                        )}
                    </div>
                  ))}
                </div>
              )}
              <div className="p-4 border-t space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Customer{" "}
                    {hasServices ? "(required for laundry)" : "(optional)"}
                  </label>
                  {customer ? (
                    <div className="flex justify-between gap-2 items-center rounded-lg bg-gray-50 p-3 text-sm">
                      <span>
                        {nameFor(customer)}
                        <small className="block text-gray-500">
                          {customer.phone}
                        </small>
                      </span>
                      <button
                        className={buttonClass}
                        aria-label="Clear customer"
                        disabled={locked}
                        onClick={() => setCustomer(null)}
                      >
                        <FiX />
                      </button>
                    </div>
                  ) : (
                    <>
                      <input
                        aria-label="Search customers"
                        className={inputClass}
                        placeholder="Search customer name or phone"
                        disabled={locked}
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                      />
                      <select
                        aria-label="Select customer"
                        className={`${inputClass} mt-2`}
                        value=""
                        disabled={locked}
                        onChange={(e) =>
                          setCustomer(
                            customers.find(
                              (item) => String(item.id) === e.target.value,
                            ) || null,
                          )
                        }
                      >
                        <option value="">
                          {hasServices
                            ? "Choose a customer"
                            : "Walk-in customer"}
                        </option>
                        {customers.map((item) => (
                          <option key={item.id} value={item.id}>
                            {nameFor(item)}
                            {item.phone ? ` · ${item.phone}` : ""}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                  {!customer && !locked && (
                    <details className="mt-2 text-sm">
                      <summary className="text-emerald-700 cursor-pointer">
                        Add a customer
                      </summary>
                      <form
                        onSubmit={createCustomer}
                        className="grid grid-cols-2 gap-2 mt-3"
                      >
                        <input
                          aria-label="New customer first name"
                          className={inputClass}
                          required
                          placeholder="First name"
                          maxLength={80}
                          value={newCustomer.first_name}
                          onChange={(e) =>
                            setNewCustomer((current) => ({
                              ...current,
                              first_name: e.target.value,
                            }))
                          }
                        />
                        <input
                          aria-label="New customer last name"
                          className={inputClass}
                          placeholder="Last name"
                          maxLength={80}
                          value={newCustomer.last_name}
                          onChange={(e) =>
                            setNewCustomer((current) => ({
                              ...current,
                              last_name: e.target.value,
                            }))
                          }
                        />
                        <input
                          aria-label="New customer phone"
                          className={inputClass}
                          placeholder="Phone (optional)"
                          maxLength={20}
                          value={newCustomer.phone}
                          onChange={(e) =>
                            setNewCustomer((current) => ({
                              ...current,
                              phone: e.target.value,
                            }))
                          }
                        />
                        <button className={buttonClass} disabled={creating}>
                          <FiPlus />
                          {creating ? "Saving…" : "Save customer"}
                        </button>
                      </form>
                    </details>
                  )}
                  {customerError && (
                    <p className="text-xs text-red-700 mt-2" role="alert">
                      {customerError}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm">
                    Order date
                    <input
                      className={`${inputClass} mt-1`}
                      type="date"
                      value={orderDate}
                      disabled={locked}
                      onChange={(e) => setOrderDate(e.target.value)}
                    />
                  </label>
                  {hasServices && (
                    <label className="text-sm">
                      Laundry due date
                      <input
                        className={`${inputClass} mt-1`}
                        type="date"
                        min={orderDate || undefined}
                        value={dueDate}
                        disabled={locked}
                        onChange={(e) => setDueDate(e.target.value)}
                      />
                    </label>
                  )}
                </div>
                <label className="block text-sm">
                  Notes
                  <textarea
                    className={`${inputClass} mt-1`}
                    rows={2}
                    maxLength={1000}
                    disabled={locked}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </label>
                <div className="text-sm space-y-2 border-y py-3">
                  <div className="flex justify-between">
                    <span>Laundry services</span>
                    <span>{money((totalCents - retailCents) / 100)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Retail products</span>
                    <span>{money(retailCents / 100)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-base">
                    <span>Total</span>
                    <span>{money(totalCents / 100)}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {method === "bank_transfer" && <ReceivingBank value={bank} onChange={setBank} disabled={locked}/>}
                  <label className="text-sm">
                    Payment method
                    <select
                      className={`${inputClass} mt-1`}
                      value={method}
                      disabled={locked}
                      onChange={(e) => { setBank(""); setMethod(e.target.value); }}
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                      <option value="bank_transfer">Bank transfer</option>
                    </select>
                  </label>
                  <label className="text-sm">
                    {method === "cash" ? "Cash received" : "Amount received"}
                    <input
                      className={`${inputClass} mt-1`}
                      type="number"
                      min="0"
                      max="999999999.99"
                      step="0.01"
                      disabled={locked}
                      value={tenderedText}
                      onChange={(e) => setAmountInput(e.target.value)}
                    />
                  </label>
                </div>
                <button
                  className="text-xs text-emerald-700 underline"
                  disabled={locked}
                  onClick={() => setAmountInput(null)}
                >
                  Set payment to full amount
                </button>
                <div className="text-sm flex justify-between">
                  <span>
                    {tenderedCents > totalCents && method === "cash"
                      ? "Change to give"
                      : "Laundry balance after payment"}
                  </span>
                  <strong>
                    {money(Math.abs(totalCents - tenderedCents) / 100)}
                  </strong>
                </div>
                <p className="text-xs text-gray-500">
                  Payment covers retail products first. Laundry services may be
                  paid later. Record card or bank payments only after confirming
                  receipt through your payment process.
                </p>
                {invalidPayment && cart.length > 0 && (
                  <p className="text-xs text-red-700">
                    {method === "bank_transfer" && !bank
                      ? "Select the account that received this transfer."
                      : "Cover the retail total in full. Non-cash payments cannot exceed the checkout total."}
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
                <button
                  className={`${primaryClass} w-full`}
                  disabled={
                    busy ||
                    refreshing ||
                    (!retryPayload &&
                      (!cart.length ||
                        invalidQuantity ||
                        invalidPayment ||
                        (hasServices && !customer) ||
                        !catalog.business_complete ||
                        !orderDate ||
                        Boolean(dueDate && dueDate < orderDate)))
                  }
                  onClick={complete}
                >
                  {busy
                    ? "Completing checkout…"
                    : retryPayload
                      ? "Retry same checkout"
                      : "Complete checkout"}
                </button>
              </div>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
