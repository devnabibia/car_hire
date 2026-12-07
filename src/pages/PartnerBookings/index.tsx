import Cookies from "js-cookie";
import toast from "react-hot-toast";
import Main from "../../components/Layouts/Main";
import { Spinner } from "../../components/Loaders";
import { useGetOwnerBookingsQuery, useUpdateBookingStatusMutation } from "../../features/api/apiSlice";
import useRtkErrors from "../../CustomHooks/RtkErrors";

const dateLabel = (value?: string) => value
  ? new Date(value).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })
  : "—";

const PartnerBookings = () => {
  const { data, isLoading, error, refetch } = useGetOwnerBookingsQuery(undefined, { skip: !Cookies.get("token") });
  const [updateStatus, { isLoading: isUpdating }] = useUpdateBookingStatusMutation();
  const errorMessage = useRtkErrors(error);
  const bookings = data?.data ?? [];

  const setStatus = async (id: string, status: "confirmed" | "cancelled") => {
    try {
      await updateStatus({ id, status }).unwrap();
      toast.success(status === "confirmed" ? "Booking confirmed." : "Booking request declined.");
      refetch();
    } catch {
      toast.error("Could not update this booking. Please refresh and try again.");
    }
  };

  return (
    <Main>
      <section className="mx-auto my-28 min-h-[60vh] max-w-6xl px-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Partner workspace</p>
        <h1 className="mt-2 text-3xl font-bold text-gray-950">Booking requests</h1>
        <p className="mt-2 mb-8 text-gray-600">Review requests for vehicles you manage and confirm dates with customers.</p>

        {!Cookies.get("token") ? (
          <div className="rounded-xl border border-dashed p-10 text-center">Sign in to view booking requests.</div>
        ) : isLoading ? (
          <div className="flex justify-center py-24"><Spinner color="black" /></div>
        ) : error ? (
          <div role="alert" className="rounded-lg bg-red-50 p-6 text-center text-red-700">
            {errorMessage || "Could not load booking requests."}
            <button onClick={() => refetch()} className="ml-2 font-semibold underline">Try again</button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <h2 className="text-xl font-semibold">No booking requests yet</h2>
            <p className="mt-2 text-gray-600">New customer requests for your vehicles will appear here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking: any) => (
              <article key={booking._id} className="rounded-xl border bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">{booking.vehicle?.vihicle_name || "Vehicle"}</h2>
                    <p className="mt-1 text-sm text-gray-600">{booking.customer?.name || "Customer"} · {booking.customer?.email || ""}</p>
                    <p className="mt-2 text-sm text-gray-600">
                      {dateLabel(booking.startDate)} – {dateLabel(booking.endDate)} · {booking.days} {booking.days === 1 ? "day" : "days"}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">Pickup: {booking.pickupLocation} · Return: {booking.returnLocation}</p>
                    {booking.notes && <p className="mt-2 text-sm text-gray-700">Note: {booking.notes}</p>}
                    <p className="mt-2 font-semibold">KES {Number(booking.totalPrice || 0).toLocaleString("en-KE")}</p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold capitalize text-amber-800">{booking.status}</span>
                </div>
                {booking.status === "pending" && (
                  <div className="mt-5 flex flex-wrap gap-3 border-t pt-4">
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => setStatus(booking._id, "confirmed")}
                      className="rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-black disabled:opacity-50"
                    >
                      Confirm booking
                    </button>
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => setStatus(booking._id, "cancelled")}
                      className="rounded-md border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      Decline request
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </Main>
  );
};

export default PartnerBookings;
