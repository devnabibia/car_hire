import { FormEvent, useContext, useMemo, useState } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import { AuthModalContext } from "../../Context/AuthModalToggleContext";
import { useCreateBookingMutation } from "../../features/api/apiSlice";
import useRtkErrors from "../../CustomHooks/RtkErrors";

interface BookingRequestProps {
  vehicleId: string;
  vehicleName: string;
  dailyRate: number;
  badge?: string;
}

const localDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const BookingRequest = ({ vehicleId, vehicleName, dailyRate, badge }: BookingRequestProps) => {
  const { toggleAuthModal }: any = useContext(AuthModalContext);
  const [createBooking, { isLoading, error }] = useCreateBookingMutation();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [returnLocation, setReturnLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const errorMessage = useRtkErrors(error);
  const today = localDateString(new Date());

  const days = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const start = new Date(`${startDate}T00:00:00`).getTime();
    const end = new Date(`${endDate}T00:00:00`).getTime();
    return end > start ? Math.ceil((end - start) / 86400000) : 0;
  }, [startDate, endDate]);

  const total = days * (Number(dailyRate) || 0);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!Cookies.get("token")) {
      toast.error("Please sign in before requesting a booking.");
      toggleAuthModal?.();
      return;
    }
    try {
      await createBooking({
        vehicleId,
        startDate,
        endDate,
        pickupLocation,
        returnLocation,
        notes,
      }).unwrap();
      setSubmitted(true);
      toast.success("Booking request sent. The owner will review it.");
    } catch {
      // The API error is displayed below the form.
    }
  };

  if (badge?.toLowerCase() === "sale") return null;

  return (
    <section className="mt-4 rounded-xl border bg-white p-5 shadow-sm">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Rental request</p>
        <h2 className="mt-1 text-xl font-bold text-gray-950">Book {vehicleName}</h2>
        <p className="mt-1 text-sm text-gray-600">
          KES {Number(dailyRate || 0).toLocaleString("en-KE")} per day. Your request stays pending until the owner confirms it.
        </p>
      </div>

      {!Cookies.get("token") ? (
        <div className="rounded-lg bg-gray-50 p-4">
          <p className="text-sm text-gray-700">Sign in to request this vehicle for your dates.</p>
          <button
            type="button"
            onClick={() => toggleAuthModal?.()}
            className="mt-3 w-full rounded-md bg-primary px-4 py-2.5 font-semibold text-white hover:bg-black"
          >
            Sign in to continue
          </button>
        </div>
      ) : submitted ? (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <h3 className="font-semibold text-green-900">Request submitted</h3>
          <p className="mt-1 text-sm text-green-800">
            Your booking request is awaiting the vehicle owner's response. You can track its status from your bookings page.
          </p>
          <a href="/my-bookings" className="mt-3 inline-block text-sm font-semibold text-green-900 underline">View my bookings</a>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-3 text-sm font-semibold text-green-900 underline"
          >
            Make another request
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-gray-700">
              Pickup date
              <input
                type="date"
                required
                min={today}
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  if (endDate && event.target.value >= endDate) setEndDate("");
                }}
                className="mt-1 block w-full rounded-md border border-gray-300 p-2.5"
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Return date
              <input
                type="date"
                required
                min={startDate || today}
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 p-2.5"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-gray-700">
              Pickup location
              <input
                required
                maxLength={160}
                value={pickupLocation}
                onChange={(event) => setPickupLocation(event.target.value)}
                placeholder="e.g. JKIA, Nairobi"
                className="mt-1 block w-full rounded-md border border-gray-300 p-2.5"
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Return location
              <input
                required
                maxLength={160}
                value={returnLocation}
                onChange={(event) => setReturnLocation(event.target.value)}
                placeholder="e.g. Westlands, Nairobi"
                className="mt-1 block w-full rounded-md border border-gray-300 p-2.5"
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700">
            Additional details (optional)
            <textarea
              rows={3}
              maxLength={1000}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Tell the owner anything important about your trip."
              className="mt-1 block w-full rounded-md border border-gray-300 p-2.5"
            />
          </label>

          {days > 0 && (
            <div className="rounded-lg bg-gray-50 p-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>{days} {days === 1 ? "day" : "days"} × KES {Number(dailyRate || 0).toLocaleString("en-KE")}</span>
                <span>KES {total.toLocaleString("en-KE")}</span>
              </div>
              <div className="mt-2 flex justify-between border-t pt-2 font-bold text-gray-950">
                <span>Estimated total</span>
                <span>KES {total.toLocaleString("en-KE")}</span>
              </div>
              <p className="mt-1 text-xs text-gray-500">Final charges and any deposit are subject to owner confirmation.</p>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {errorMessage || "We could not submit your booking. Please try again."}
            </p>
          )}
          <button
            type="submit"
            disabled={isLoading || !days || !pickupLocation.trim() || !returnLocation.trim()}
            className="w-full rounded-md bg-primary px-4 py-3 font-semibold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Sending request..." : "Request booking"}
          </button>
        </form>
      )}
    </section>
  );
};

export default BookingRequest;
