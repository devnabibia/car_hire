import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/dist/query/react";
import { CarProps, PackagesProps } from "../../Types";
import Cookies from "js-cookie";

const baseUrl: string = import.meta.env.VITE_BASE_URL || "http://localhost:5000/api";
const authHeaders = () => ({ Authorization: `Bearer ${Cookies.get("token") || ""}` });

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl }),
  tagTypes: ["Booking"],
  endpoints: (builder) => ({
    // Authentication
    registerUser: builder.mutation({
      query: (user) => ({ url: "/register", method: "POST", body: user }),
    }),
    loginUser: builder.mutation({
      query: (user) => ({ url: "/login", method: "POST", body: user }),
    }),
    logoutUser: builder.mutation({
      query: () => ({ url: "/logout", method: "POST", headers: authHeaders() }),
    }),
    getUserById: builder.query<any, any>({
      query: (user_id) => ({ url: `user/${user_id}`, headers: authHeaders() }),
    }),
    suspendAccount: builder.mutation<any, any>({
      query: ({ active, id }) => ({
        url: `/suspend-account/${id}`, method: "POST", body: { active }, headers: authHeaders(),
      }),
    }),
    getAllUsers: builder.query<any, { status: string; role: string; q: string; page: string; limit: string }>({
      query: ({ status, q, role, page, limit }) => ({
        url: `/all-users?page=${page}&limit=${limit}&status=${status}&role=${role}&q=${q}`,
        headers: authHeaders(),
      }),
    }),
    removeUserById: builder.mutation<any, any>({
      query: (user_id) => ({ url: `remove-user/${user_id}`, method: "DELETE", headers: authHeaders() }),
    }),

    // Vehicle catalogue
    getVihiclesByParams: builder.query<any, {
      car_name: string | null; car_type: string | null; transmission_type: string | null;
      min_price: string | null; max_price: string | null; page: string | null; limit: string | null;
    }>({
      query: (arg) => {
        const params = new URLSearchParams();
        Object.entries(arg).forEach(([key, value]) => {
          if (value !== null && value !== undefined && value !== "") params.set(key, value);
        });
        return { url: `all-vihicles-by-params?${params.toString()}` };
      },
    }),
    getVihiclesByOwner: builder.query<any, any>({
      query: (ownerId) => ({ url: `/all-vihicles-by-owner/${ownerId}`, headers: authHeaders() }),
    }),
    getVihicles: builder.query<any, { page: any }>({
      query: ({ page }) => `all-vihicles?page=${page}`,
    }),
    getVihiclesDefault: builder.query<CarProps[], null>({
      query: () => "all-vihicles-default",
    }),
    getVihicleById: builder.query<any, string | undefined>({
      query: (vihicleId) => `get-vihicle/${vihicleId}`,
    }),
    addNewVihicle: builder.mutation({
      query: (vihicle) => ({
        url: "create-vihicle", method: "POST", body: vihicle,
        headers: authHeaders(),
      }),
    }),
    updateVihicle: builder.mutation({
      query: ({ id, body }) => ({
        url: `/update-vihicle/${id}`, method: "POST", body, headers: authHeaders(),
      }),
    }),
    removeVihicle: builder.mutation({
      query: (vihicleId) => ({ url: `delete-vihicle/${vihicleId}`, method: "POST", headers: authHeaders() }),
    }),

    // Newsletter and callback requests
    subscribe: builder.mutation({
      query: (subscriber) => ({ url: "subscribe", method: "POST", body: subscriber }),
    }),
    unsubscribe: builder.mutation({
      query: ({ isActive, email }) => ({
        url: "/unsubscribe", method: "POST", body: { isActive, email }, headers: authHeaders(),
      }),
    }),
    getAllsubscriptions: builder.query<any, { status: string; q: string; page: string; limit: string }>({
      query: ({ status, q, page, limit }) => ({
        url: `/get-all-subscriptions?page=${page}&limit=${limit}&status=${status}&q=${q}`,
        headers: authHeaders(),
      }),
    }),
    createRequestCallBack: builder.mutation<any, any>({
      query: (rcq_body) => ({ url: "/request-callback", body: rcq_body, method: "POST" }),
    }),
    getRequestCallBackById: builder.query<any, { page: string; limit: string; q: string; agent_id: string }>({
      query: ({ agent_id, page, limit, q }) => ({
        url: `/get-cbrequests?agent_id=${agent_id}&page=${page}&limit=${limit}&q=${q}`,
        headers: authHeaders(),
      }),
    }),
    getAllRequestCallBack: builder.query<any, { page: string; limit: string; q: string }>({
      query: ({ page, limit, q }) => ({
        url: `/get-all-cbrequests?page=${page}&limit=${limit}&q=${q}`,
        headers: authHeaders(),
      }),
    }),

    // Packages
    getAllPackages: builder.query<PackagesProps, void>({
      query: () => ({ url: "get-packages", headers: authHeaders() }),
    }),
    updatePackage: builder.mutation<PackagesProps, { body: PackagesProps; _id: string | undefined }>({
      query: ({ body, _id }) => ({
        url: `/update-package/${_id}`, method: "POST", body, headers: authHeaders(),
      }),
    }),
    getPackageById: builder.query<any, { id: string | undefined }>({
      query: ({ id }) => ({ url: `get-package/${id}`, headers: authHeaders() }),
    }),
    removePackage: builder.mutation<PackagesProps, { _id: string | undefined }>({
      query: ({ _id }) => ({ url: `remove-package/${_id}`, method: "POST", headers: authHeaders() }),
    }),
    createPackage: builder.mutation<PackagesProps, { body: PackagesProps }>({
      query: ({ body }) => ({ url: "new-package", body, method: "POST", headers: authHeaders() }),
    }),

    // Rental bookings
    createBooking: builder.mutation<any, {
      vehicleId: string; startDate: string; endDate: string;
      pickupLocation: string; returnLocation: string; notes?: string;
    }>({
      query: (body) => ({ url: "/bookings", method: "POST", body, headers: authHeaders() }),
      invalidatesTags: ["Booking"],
    }),
    getMyBookings: builder.query<any, void>({
      query: () => ({ url: "/bookings/mine", headers: authHeaders() }),
      providesTags: ["Booking"],
    }),
    getOwnerBookings: builder.query<any, void>({
      query: () => ({ url: "/bookings/received", headers: authHeaders() }),
      providesTags: ["Booking"],
    }),
    initiateMpesaPayment: builder.mutation<any, { id: string; phoneNumber: string }>({
      query: ({ id, phoneNumber }) => ({
        url: `/bookings/${id}/payments/mpesa`, method: "POST", body: { phoneNumber }, headers: authHeaders(),
      }),
      invalidatesTags: ["Booking"],
    }),
    updateBookingStatus: builder.mutation<any, { id: string; status: "confirmed" | "cancelled" | "completed" }>({
      query: ({ id, status }) => ({
        url: `/bookings/${id}/status`, method: "PATCH", body: { status }, headers: authHeaders(),
      }),
      invalidatesTags: ["Booking"],
    }),
  }),
});

export const {
  useGetVihiclesQuery,
  useGetVihicleByIdQuery,
  useAddNewVihicleMutation,
  useUpdateVihicleMutation,
  useRegisterUserMutation,
  useLoginUserMutation,
  useUnsubscribeMutation,
  useSubscribeMutation,
  useGetAllsubscriptionsQuery,
  useGetVihiclesByParamsQuery,
  useGetVihiclesDefaultQuery,
  useGetAllUsersQuery,
  useGetAllRequestCallBackQuery,
  useLogoutUserMutation,
  useRemoveUserByIdMutation,
  useGetUserByIdQuery,
  useSuspendAccountMutation,
  useGetVihiclesByOwnerQuery,
  useRemoveVihicleMutation,
  useCreateRequestCallBackMutation,
  useGetRequestCallBackByIdQuery,
  useGetAllPackagesQuery,
  useUpdatePackageMutation,
  useGetPackageByIdQuery,
  useRemovePackageMutation,
  useCreatePackageMutation,
  useCreateBookingMutation,
  useGetMyBookingsQuery,
  useGetOwnerBookingsQuery,
  useUpdateBookingStatusMutation,
  useInitiateMpesaPaymentMutation,
} = apiSlice;
