import { useEffect, useState } from "react";
import { RequestService, cleanUpErr } from "../../services";
import toast from "../../utils/Toast";

const field = "block w-full border rounded-lg p-2 mt-1 bg-white";
const primary =
  "px-4 py-2 rounded-lg bg-primary text-white disabled:opacity-50";

export default function BusinessOptions() {
  const [options, setOptions] = useState(null);
  const [busy, setBusy] = useState(false);
  const [area, setArea] = useState(null);
  useEffect(() => {
    RequestService.get("/business-options")
      .then((res) => setOptions(res.data.data))
      .catch(cleanUpErr);
  }, []);
  async function save(payload, form) {
    setBusy(true);
    try {
      const res = await RequestService.post("/business-options", payload);
      setOptions(res.data.data);
      form?.reset();
      if (payload.action.endsWith("area")) setArea(null);
      toast.success("Settings saved");
    } catch (err) {
      cleanUpErr(err);
    } finally {
      setBusy(false);
    }
  }
  function submit(e, action) {
    e.preventDefault();
    save(
      { action, ...Object.fromEntries(new FormData(e.currentTarget)) },
      e.currentTarget,
    );
  }
  if (!options?.can_manage) return null;
  return (
    <fieldset disabled={busy} className="min-w-0 space-y-6 text-sm">
      <section className="rounded-xl bg-white border p-5 space-y-4">
        <h3 className="font-bold text-lg">Receiving bank accounts</h3>
        <p>
          Choose an account when recording a transfer. Only the account marked
          for bookings is shown to customers online.
        </p>
        {options.accounts.map((bank) => (
          <div
            key={bank.id}
            className="flex flex-wrap items-center gap-3 border-b pb-3"
          >
            <div className="grow break-words">
              <strong>
                {bank.bank_name} · {bank.account_number}
              </strong>
              <p>{bank.account_name}</p>
            </div>
            {bank.public ? (
              <span className="text-green-700">Shown on bookings</span>
            ) : (
              <button
                type="button"
                className="text-primary"
                onClick={() => save({ action: "publish_bank", id: bank.id })}
              >
                Use for bookings
              </button>
            )}
            <button
              type="button"
              className="text-red-600"
              onClick={() => {
                if (
                  window.confirm(
                    "Archive this account? It will no longer be available for transfers or bookings. Past payments will be kept.",
                  )
                )
                  save({ action: "archive_bank", id: bank.id });
              }}
            >
              Archive
            </button>
          </div>
        ))}
        <form
          className="grid sm:grid-cols-2 gap-3 items-end"
          onSubmit={(e) => submit(e, "add_bank")}
        >
          <label>
            Bank name
            <input name="bank_name" required maxLength={80} className={field} />
          </label>
          <label>
            Account number
            <input
              name="account_number"
              inputMode="numeric"
              pattern="[0-9]+"
              required
              maxLength={30}
              className={field}
            />
          </label>
          <label>
            Account name
            <input
              name="account_name"
              required
              maxLength={120}
              className={field}
            />
          </label>
          <button className={primary}>Add account</button>
        </form>
      </section>
      <section className="rounded-xl bg-white border p-5 space-y-4">
        <h3 className="font-bold text-lg">Pickup areas</h3>
        <p>
          Customers choosing pickup must select a listed area. With no areas,
          pickup has no transport charge. Enable pickup on your landing page.
        </p>
        {options.areas.map((a) => (
          <div
            key={a.id}
            className="flex flex-wrap items-center gap-3 border-b pb-3"
          >
            <strong className="grow break-words">{a.name}</strong>
            <span>₦{Number(a.fee).toLocaleString()}</span>
            <button
              type="button"
              className="text-primary"
              onClick={() => setArea(a)}
            >
              Edit
            </button>
            <button
              type="button"
              className="text-red-600"
              onClick={() => {
                if (
                  window.confirm(
                    "Remove this pickup area from online bookings?",
                  )
                )
                  save({ action: "remove_area", id: a.id });
              }}
            >
              Remove
            </button>
          </div>
        ))}
        <form
          key={area?.id || "new"}
          className="grid sm:grid-cols-2 gap-3 items-end"
          onSubmit={(e) => submit(e, "save_area")}
        >
          {area && <input type="hidden" name="id" value={area.id} />}
          <label>
            Area name
            <input
              name="name"
              required
              maxLength={100}
              className={field}
              defaultValue={area?.name}
            />
          </label>
          <label>
            Transport cost (₦)
            <input
              name="fee"
              type="number"
              required
              min="0"
              step="0.01"
              className={field}
              defaultValue={area?.fee}
            />
          </label>
          <button className={primary}>
            {area ? "Save changes" : "Add area"}
          </button>
          {area && (
            <button type="button" onClick={() => setArea(null)}>
              Cancel
            </button>
          )}
        </form>
      </section>
    </fieldset>
  );
}
