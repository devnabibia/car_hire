import { useContext, useState } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import Main from "../../components/Layouts/Main";
import { Spinner } from "../../components/Loaders";
import { AuthModalContext } from "../../Context/AuthModalToggleContext";
import { useGetMyBookingsQuery, useUpdateBookingStatusMutation, useInitiateMpesaPaymentMutation } from "../../features/api/apiSlice";
import useRtkErrors from "../../CustomHooks/RtkErrors";

const formatDate = (value?: string) => value
  ? new Date(value).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })
  : "—";

const formatMoney = (value?: number) => `KES ${Number(value || 0).toLocaleString("en-KE")}`;

const statusStyle: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-green-100 text-green-800",
  cancelled: "bg-gray-100 text-gray-700",
  completed: "bg-blue-100 text-blue-800",
};

const MyBookings = () => {
  const { toggleAuthModal }: any = useContext(AuthModalContext);
  const { data, isLoading, error, refetch } = useGetMyBookingsQuery(undefined, { skip: !Cookies.get("token"), pollingInterval: 10000 });
  const [initiatePayment, { isLoading: isPaying }] = useInitiateMpesaPaymentMutation();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [payingBookingId, setPayingBookingId] = useState("");
  const [updateStatus, { isLoading: isUpdating }] = useUpdateBookingStatusMutation();
  const errorMessage = useRtkErrors(error);
  const bookings = data?.data ?? [];

  const payWithMpesa = async (id: string) => {
    if (!phoneNumber.trim()) {
      toast.error("Enter the Safaricom number that should receive the M-Pesa prompt.");
      return;
    }
    setPayingBookingId(id);
    try {
      const result = await initiatePayment({ id, phoneNumber }).unwrap();
      toast.success(result.msg || "M-Pesa prompt sent. Check your phone.");
      refetch();
    } catch (paymentError: any) {
      toast.error(paymentError?.data?.msg || "Could not start the M-Pesa payment.");
    } finally {
      setPayingBookingId("");
    }
  };

  const cancelBooking = async (id: string) => {
    try {
      await updateStatus({ id, status: "cancelled" }).unwrap();
      toast.success("Booking cancelled.");
      refetch();
    } catch {
      toast.error("We could not cancel this booking. Please try again.");
    }
  };

  return (
    <Main>
      <section className="mx-auto my-28 min-h-[60vh] max-w-6xl px-4">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Your account</p>
          <h1 className="mt-2 text-3xl font-bold text-gray-950">My bookings</h1>
          <p className="mt-2 text-gray-600">Track rental requests and booking confirmations.</p>
        </div>

        {!Cookies.get("token") ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <h2 className="text-xl font-semibold">Sign in to view your bookings</h2>
            <p className="mt-2 text-gray-600">Your booking requests are linked to your account.</p>
            <button onClick={() => toggleAuthModal?.()} className="mt-5 rounded-md bg-primary px-6 py-3 font-semibold text-white hover:bg-black">
              Sign in
            </button>
          </div>
        ) : isLoading ? (
          <div className="flex justify-center py-24"><Spinner color="black" /></div>
        ) : error ? (
          <div role="alert" className="rounded-lg bg-red-50 p-6 text-center text-red-700">
            {errorMessage || "Could not load your bookings."}
            <button onClick={() => refetch()} className="ml-2 font-semibold underline">Try again</button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <h2 className="text-xl font-semibold">No bookings yet</h2>
            <p className="mt-2 text-gray-600">When you request a vehicle, its booking status will appear here.</p>
            <a href="/cars" className="mt-5 inline-block rounded-md bg-primary px-6 py-3 font-semibold text-white hover:bg-black">Browse vehicles</a>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking: any) => (
              <article key={booking._id} className="grid gap-4 rounded-xl border bg-white p-5 shadow-sm md:grid-cols-[1fr_auto] md:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-bold text-gray-950">{booking.vehicle?.vihicle_name || "Vehicle booking"}</h2>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle[booking.status] || "bg-gray-100 text-gray-700"}`}>
                      {booking.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">
                    {formatDate(booking.startDate)} – {formatDate(booking.endDate)} · {booking.days} {booking.days === 1 ? "day" : "days"}
                  </p>
                  <p className="mt-1 text-sm text-gray-600">Pickup: {booking.pickupLocation} · Return: {booking.returnLocation}</p>
                  <p className="mt-2 font-semibold text-gray-950">{formatMoney(booking.totalPrice)}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    Payment: <span className="font-semibold capitalize">{booking.paymentStatus || "unpaid"}</span>
                    {booking.mpesaReceiptNumber ? " · Receipt: " + booking.mpesaReceiptNumber : ""}
                  </p>
                  {booking.paymentStatus === "pending" && (
                    <p className="mt-2 text-sm text-amber-700">M-Pesa prompt sent to {booking.mpesaPhone || "your phone"}. Complete it on your phone; this page checks for confirmation automatically.</p>
                  )}
                  {booking.paymentStatus === "failed" && (
                    <p className="mt-2 text-sm text-red-700">{booking.mpesaResultDescription || "The M-Pesa payment was not completed. You can try again."}</p>
                  )}
                  {booking.status === "confirmed" && booking.paymentStatus !== "paid" && booking.paymentStatus !== "pending" && (
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input type="tel" inputMode="tel" autoComplete="tel" value={phoneNumber}
                        onChange={(event) => setPhoneNumber(event.target.value)}
                        placeholder="M-Pesa number (0712345678)" aria-label="M-Pesa phone number"
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary sm:max-w-xs" />
                      <button type="button" disabled={isPaying} onClick={() => payWithMpesa(booking._id)}
                        className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-black disabled:opacity-50">
                        {isPaying && payingBookingId === booking._id ? "Sending prompt..." : "Pay with M-Pesa"}
                      </button>
                    </div>
                  )}
                </div>
                {(booking.status === "pending" || booking.status === "confirmed") && (
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => cancelBooking(booking._id)}
                    className="rounded-md border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    {isUpdating ? "Updating..." : "Cancel booking"}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </Main>
  );
};

export default MyBookings;
