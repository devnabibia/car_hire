import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { FaAngleRight } from "react-icons/fa6";
import { CiLocationOn, CiShoppingTag } from "react-icons/ci";
import { GrShareOption } from "react-icons/gr";

import CarCarousel from "./CarCarousel";
import Main from "../../components/Layouts/Main";
import SingleRide from "../../components/Portfolio/SingleRide";
import {
  useGetVihicleByIdQuery,
  useGetVihiclesDefaultQuery,
} from "../../features/api/apiSlice";
import { CardSkeleton, Spinner } from "../../components/Loaders";
import VihicleAgent from "../../components/VihicleAgent";
import BookingRequest from "../../components/BookingRequest";

const getErrorMessage = (error: any): string => {
  if (!error) return "";
  if ("error" in error && error.error) return String(error.error);
  const message = error?.data?.msg ?? error?.data?.message;
  return message ? String(message) : "Something went wrong while loading this vehicle.";
};

const CarDetails = () => {
  const { Id } = useParams();
  const {
    data: similarData,
    isLoading: isSimilarLoading,
  } = useGetVihiclesDefaultQuery(null);
  const {
    data: vehicleResponse,
    error: vehicleError,
    isLoading: isVehicleLoading,
  } = useGetVihicleByIdQuery(Id, { skip: !Id });

  const [isCopied, setIsCopied] = useState(false);
  const vehicle = vehicleResponse?.data;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [Id]);

  const features = useMemo(() => {
    const rawFeatures = vehicle?.features;
    if (Array.isArray(rawFeatures)) {
      return rawFeatures.flatMap((feature: string) => feature.split(","))
        .map((feature: string) => feature.trim())
        .filter(Boolean);
    }
    if (typeof rawFeatures === "string") {
      return rawFeatures.split(",").map((feature: string) => feature.trim()).filter(Boolean);
    }
    return [];
  }, [vehicle?.features]);

  const similarVehicles = (similarData ?? [])
    .filter((item: any) =>
      item._id !== vehicle?._id &&
      (item.car_type === vehicle?.car_type || item.vihicle_type === vehicle?.vihicle_type)
    )
    .slice(0, 4);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 1800);
    } catch {
      setIsCopied(false);
    }
  };

  return (
    <Main>
      <div className="mx-auto mt-24 max-w-7xl px-4">
        <div className="my-5 flex items-center gap-3">
          <a href="/" className="text-sm text-gray-600 hover:text-black">Home</a>
          <FaAngleRight className="text-xs text-gray-400" />
          <p className="min-w-0 flex-1 truncate text-left text-sm font-medium">
            {vehicle?.vihicle_name ?? "Vehicle details"}
          </p>
          {vehicle && (
            <button
              type="button"
              onClick={copyLink}
              className="flex shrink-0 items-center gap-2 rounded-lg border px-4 py-2 text-sm hover:bg-slate-50"
              aria-label="Copy vehicle page link"
            >
              <GrShareOption />
              {isCopied ? "Link copied" : "Share"}
            </button>
          )}
        </div>
        <hr />

        {isVehicleLoading && (
          <div className="flex min-h-96 items-center justify-center">
            <Spinner color="black" />
          </div>
        )}

        {!isVehicleLoading && vehicleError && (
          <div className="my-24 rounded-lg border border-red-200 bg-red-50 p-8 text-center text-red-700">
            {getErrorMessage(vehicleError)}
          </div>
        )}

        {!isVehicleLoading && !vehicleError && !vehicle && (
          <div className="my-24 rounded-lg border border-dashed p-10 text-center">
            <h1 className="text-xl font-semibold">Vehicle not found</h1>
            <p className="mt-2 text-gray-600">This listing may have been removed or is no longer available.</p>
            <a href="/cars" className="mt-5 inline-block font-semibold text-primary hover:underline">Browse available vehicles</a>
          </div>
        )}

        {vehicle && (
          <>
            <section className="mx-auto flex max-w-7xl flex-col justify-center gap-8 py-8 lg:flex-row">
              <div className="min-w-0 flex-1">
                <CarCarousel images={vehicle.vihicle_images ?? []} />
              </div>
              <div className="w-full lg:max-w-md">
                <VihicleAgent owner_id={vehicle.owner} vihicle={vehicle} />
                <BookingRequest
                  vehicleId={vehicle._id}
                  vehicleName={vehicle.vihicle_name}
                  dailyRate={vehicle.hire_price}
                  badge={vehicle.badge}
                />
              </div>
            </section>

            <section className="grid gap-10 border-t py-10 md:grid-cols-2">
              <div className="space-y-8">
                <div>
                  <h2 className="mb-4 text-lg font-semibold">Vehicle features</h2>
                  {features.length ? (
                    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {features.map((feature: string, index: number) => (
                        <li key={`${feature}-${index}`} className="flex items-center gap-2 text-sm text-gray-700">
                          <CiShoppingTag className="shrink-0 text-lg" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">No features have been provided for this listing.</p>
                  )}
                </div>
                <div>
                  <h2 className="mb-3 text-lg font-semibold">Location</h2>
                  <p className="flex items-center gap-2 text-gray-700">
                    <CiLocationOn /> {vehicle.location || "Location not specified"}
                  </p>
                </div>
              </div>
              <div>
                <h2 className="mb-3 text-lg font-semibold">About {vehicle.vihicle_name}</h2>
                <p className="whitespace-pre-line leading-7 text-gray-700">
                  {vehicle.description || "The owner has not added a description yet."}
                </p>
              </div>
            </section>
          </>
        )}
      </div>

      {vehicle && (
        <section className="mx-auto mt-12 max-w-7xl px-4 pb-20">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-950">Similar vehicles</h2>
            <p className="mt-2 text-gray-600">Explore more vehicles you may be interested in.</p>
          </div>
          {isSimilarLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <CardSkeleton skeletonList={4} />
            </div>
          ) : similarVehicles.length ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {similarVehicles.map((item: any) => (
                <SingleRide
                  key={item._id}
                  _id={item._id}
                  description={item.description}
                  features={item.features}
                  vihicle_images={item.vihicle_images}
                  vihicle_type={item.vihicle_type}
                  vihicle_name={item.vihicle_name}
                  transmission_type={item.transmission_type}
                  badge={item.badge}
                  hire_price={item.hire_price ?? item.hiire_price}
                  no_of_passengers={item.no_of_passengers}
                  fuel_consumption={item.fuel_consumption}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed p-8 text-center text-gray-600">
              There are no similar vehicles available right now.
            </p>
          )}
        </section>
      )}
    </Main>
  );
};

export default CarDetails;
