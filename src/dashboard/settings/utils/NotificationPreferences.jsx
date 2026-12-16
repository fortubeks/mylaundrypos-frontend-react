import { useEffect, useState } from "react";
import { cleanUpErr, RequestService } from "../../../services";
import { NotificationService } from "../../../services/notification";
import toast from "../../../utils/Toast";
import { RiMailLine, RiBellLine } from "react-icons/ri";

export default function NotificationPreferences() {
  const [bookingEmailEnabled, setBookingEmailEnabled] = useState(true);
  const [orderEmailEnabled, setOrderEmailEnabled] = useState(true);
  const [loading, setLoading] = useState({ booking: false, order: false });
  const [customerChannels, setCustomerChannels] = useState({ sms: false, whatsapp: false });
  const [smsUsername, setSmsUsername] = useState("");
  const [smsApiKey, setSmsApiKey] = useState("");
  const [smsSender, setSmsSender] = useState("");
  const [smsApiConfigured, setSmsApiConfigured] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await RequestService.get("/user/settings");
        const setting = res.data?.data?.setting;
        if (setting) {
          setSmsUsername(setting.sms_api_username || "");
          setSmsSender(setting.sms_sender || "");
          setSmsApiConfigured(Boolean(setting.sms_api_configured));
          setCustomerChannels({
            sms: Boolean(setting.customer_order_sms_notifications),
            whatsapp: Boolean(setting.customer_order_whatsapp_notifications),
          });
          if (typeof setting.booking_email_notifications !== "undefined") {
            setBookingEmailEnabled(
              Boolean(setting.booking_email_notifications),
            );
          }
          if (typeof setting.order_email_notifications !== "undefined") {
            setOrderEmailEnabled(Boolean(setting.order_email_notifications));
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setFetching(false);
      }
    };
    fetchSettings();
  }, []);

  const handleBookingToggle = async () => {
    const newValue = !bookingEmailEnabled;
    setBookingEmailEnabled(newValue);
    setLoading((l) => ({ ...l, booking: true }));
    try {
      await NotificationService.updateEmailPreference("booking", newValue);
      toast.success(
        newValue
          ? "Booking email notifications enabled"
          : "Booking email notifications disabled",
      );
    } catch (err) {
      setBookingEmailEnabled(!newValue);
      cleanUpErr(err);
    } finally {
      setLoading((l) => ({ ...l, booking: false }));
    }
  };

  const handleOrderToggle = async () => {
    const newValue = !orderEmailEnabled;
    setOrderEmailEnabled(newValue);
    setLoading((l) => ({ ...l, order: true }));
    try {
      await NotificationService.updateEmailPreference("order", newValue);
      toast.success(
        newValue
          ? "Order email notifications enabled"
          : "Order email notifications disabled",
      );
    } catch (err) {
      setOrderEmailEnabled(!newValue);
      cleanUpErr(err);
    } finally {
      setLoading((l) => ({ ...l, order: false }));
    }
  };

  const handleCustomerToggle = async (channel) => {
    const enabled = !customerChannels[channel];
    setLoading((current) => ({ ...current, [channel]: true }));
    try {
      const response = await RequestService.put("/user/settings/notification-preferences", {
        [`customer_order_${channel}_notifications`]: enabled,
      });
      const savedValue =
        response.data?.data?.[`customer_order_${channel}_notifications`];
      if (savedValue !== enabled) {
        toast.error("The server did not confirm saving this notification preference. Please try again later.");
        return;
      }
      setCustomerChannels((current) => ({ ...current, [channel]: enabled }));
      toast.success(`Customer ${channel === "sms" ? "SMS" : "WhatsApp"} notifications ${enabled ? "enabled" : "disabled"}`);
    } catch (err) {
      cleanUpErr(err);
    } finally {
      setLoading((current) => ({ ...current, [channel]: false }));
    }
  };

  const handleSmsCredentialsSave = async (event) => {
    event.preventDefault();
    setLoading((current) => ({ ...current, smsCredentials: true }));
    try {
      const credentials = {
        sms_api_username: smsUsername,
        sms_sender: smsSender.trim() || undefined,
      };
      if (smsApiKey) credentials.sms_api_key = smsApiKey;
      await RequestService.put("/user/settings/sms-credentials", credentials);
      setSmsApiKey("");
      setSmsApiConfigured(true);
      toast.success("eBulkSMS credentials saved");
    } catch (err) {
      cleanUpErr(err);
    } finally {
      setLoading((current) => ({ ...current, smsCredentials: false }));
    }
  };

  return (
    <div className="bg-white border border-[#E7E7E7] rounded-[14px] p-5 flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <RiBellLine className="text-[#00BE9C] text-xl" />
        <h3 className="font-semibold text-[#292D32] text-sm">
          Notification Preferences
        </h3>
      </div>

      {/* Booking toggle */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <RiMailLine className="text-gray-400 text-lg mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-[#292D32]">
              Booking Email Notifications
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              Receive an email whenever a customer makes a new booking through
              your landing page.
            </p>
          </div>
        </div>

        <button
          onClick={handleBookingToggle}
          disabled={loading.booking || fetching}
          className={`relative w-11 h-6 rounded-full shrink-0 transition-colors duration-200 focus:outline-none ${
            bookingEmailEnabled ? "bg-[#00BE9C]" : "bg-gray-300"
          } ${loading.booking || fetching ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
          role="switch"
          aria-checked={bookingEmailEnabled}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
              bookingEmailEnabled ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* Order toggle */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <RiMailLine className="text-gray-400 text-lg mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-[#292D32]">
              Order Email Notifications
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              Receive an email whenever a new order is
              created on your dashboard.
            </p>
          </div>
        </div>

        <button
          onClick={handleOrderToggle}
          disabled={loading.order || fetching}
          className={`relative w-11 h-6 rounded-full shrink-0 transition-colors duration-200 focus:outline-none ${
            orderEmailEnabled ? "bg-[#00BE9C]" : "bg-gray-300"
          } ${loading.order || fetching ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
          role="switch"
          aria-checked={orderEmailEnabled}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
              orderEmailEnabled ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>
      <div className="border-t pt-4 flex flex-col gap-4">
        <p className="text-sm font-semibold text-[#292D32]">Customer order notifications</p>
        <p className="text-xs text-gray-500">
          SMS confirms new orders. WhatsApp sends new-order confirmations and order status updates to the customer's phone number.
        </p>
        {[{ channel: "sms", label: "Customer SMS confirmations" },
          { channel: "whatsapp", label: "Customer WhatsApp notifications" }].map(({ channel, label }) => (
          <div key={channel} className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-[#292D32]">{label}</p>
            <button
              type="button"
              onClick={() => handleCustomerToggle(channel)}
              disabled={fetching || loading[channel]}
              role="switch"
              aria-label={label}
              aria-checked={customerChannels[channel]}
              className={`relative w-11 h-6 rounded-full shrink-0 transition-colors duration-200 focus:outline-none ${customerChannels[channel] ? "bg-[#00BE9C]" : "bg-gray-300"} ${fetching || loading[channel] ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${customerChannels[channel] ? "translate-x-5" : "translate-x-0"}`} />
            </button>
          </div>
        ))}
        {fetching ? null : (
          <form onSubmit={handleSmsCredentialsSave} className="border-t pt-4 flex flex-col gap-3">
            <div>
              <p className="text-sm font-semibold text-[#292D32]">eBulkSMS API credentials</p>
              <p className="text-xs text-gray-500 mt-1">
                Enter the eBulkSMS username and API key used to send customer order SMS.
                {smsApiConfigured ? " A key is saved; leave the key field blank to keep it." : ""}
              </p>
            </div>
            <label className="flex flex-col gap-1 text-xs font-medium text-[#292D32]">
              eBulkSMS username
              <input
                type="text"
                value={smsUsername}
                onChange={(event) => setSmsUsername(event.target.value)}
                autoComplete="username"
                maxLength={255}
                required
                className="rounded-md border border-gray-300 px-3 py-2 text-sm font-normal"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-[#292D32]">
              eBulkSMS API key
              <input
                type="password"
                value={smsApiKey}
                onChange={(event) => setSmsApiKey(event.target.value)}
                autoComplete="new-password"
                maxLength={255}
                required={!smsApiConfigured}
                placeholder={smsApiConfigured ? "Saved key — enter a new key to replace it" : ""}
                className="rounded-md border border-gray-300 px-3 py-2 text-sm font-normal"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-[#292D32]">
              SMS sender name (max 11 characters)
              <input
                type="text"
                value={smsSender}
                onChange={(event) => setSmsSender(event.target.value.substring(0, 11))}
                maxLength={11}
                placeholder="e.g. MyLaundry"
                className="rounded-md border border-gray-300 px-3 py-2 text-sm font-normal"
              />
            </label>
            <button
              type="submit"
              disabled={fetching || loading.smsCredentials || !smsUsername.trim() || (!smsApiConfigured && !smsApiKey)}
              className="self-start rounded-md bg-[#00BE9C] px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading.smsCredentials ? "Saving..." : "Save SMS credentials"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
