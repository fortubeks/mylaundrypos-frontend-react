import { useEffect, useState } from "react";
import { RequestService, cleanUpErr } from "../services";

export default function ReceivingBank({ value, onChange, disabled }) {
  const [banks, setBanks] = useState(null);
  useEffect(() => {
    RequestService.get("/business-options")
      .then((res) => setBanks(res.data.data.accounts))
      .catch(cleanUpErr);
  }, []);
  return (
    <label className="block text-sm col-span-full">
      Receiving bank account
      <select
        required
        disabled={disabled}
        className="mt-1 w-full rounded-lg border p-2 bg-white"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Select an account</option>
        {banks?.map((bank) => (
          <option key={bank.id} value={bank.id}>
            {bank.bank_name} · {bank.account_number} · {bank.account_name}
          </option>
        ))}
      </select>
      {banks?.length === 0 && (
        <span className="block mt-2 text-amber-700">
          Ask the business owner to add an account in Settings.
        </span>
      )}
    </label>
  );
}
