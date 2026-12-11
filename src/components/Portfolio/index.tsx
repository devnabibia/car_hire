import React from "react";
import SingleRide from "./SingleRide";
import { CarProps } from "../../Types";
import CarTypes from "../CarTypes";
import { useGetVihiclesQuery } from "../../features/api/apiSlice";
import { CardSkeleton } from "../Loaders";
import { useNavigate } from "react-router-dom";

const mazdaModels = [
  "Mazda CX-5",
  "Mazda CX-60",
  "Mazda CX-80",
  "Mazda CX-30",
  "Mazda CX-50",
  "Mazda 3",
  "Mazda Demio",
  "Mazda Axela",
];

const Portifolio: React.FC = () => {
  const navigate = useNavigate();
  const { data, error, isLoading } = useGetVihiclesQuery({ page: 1 });

  var errorMsg = "";
  if (error) {
    if ("status" in error) {
      "error" in error
        ? (errorMsg = error.error)
        : (errorMsg = JSON.parse(JSON.stringify(error.data)).msg);
    }
  }

  const searchModel = (model: string) => {
    navigate({
      pathname: "/cars",
      search: `?car_name=${encodeURIComponent(model)}&car_type=&transmission_type=&min_price=&max_price=`,
    });
  };

  return (
    <section className="relative py-24 max-w-7xl lg:mx-auto px-4 flex items-center justify-center overflow-hidden">
      <div className="flex flex-col items-center justify-center gap-4 w-full mx-auto">
        <p className="text-center font-bold text-primary">Mazda collection</p>
        <h2 className="text-3xl text-gray-950 font-bold text-center">
          Discover the Latest Mazda Models
        </h2>
        <p className="max-w-2xl text-center text-sm leading-6 text-gray-600">
          Explore popular Mazda SUVs, sedans and hatchbacks. Select a model to
          check matching vehicles currently listed for hire.
        </p>
        <div className="flex w-full flex-wrap justify-center gap-3 py-5">
          {mazdaModels.map((model) => (
            <button
              key={model}
              type="button"
              onClick={() => searchModel(model)}
              className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 transition hover:border-primary hover:bg-primary hover:text-white"
            >
              {model}
            </button>
          ))}
        </div>

        <div className="mt-12 w-full">
          <p className="mb-5 text-center font-bold text-primary">Browse by body style</p>
          <CarTypes />
        </div>

        <div className="mt-20 w-full">
          <p className="mb-3 text-center font-bold text-primary">Available now</p>
          <h3 className="mb-10 text-center text-2xl font-bold text-gray-950">
            Featured vehicles
          </h3>
          {error && !isLoading && (
            <div className="mt-8 flex w-full items-center justify-center text-center">
              <div>{errorMsg}</div>
            </div>
          )}
          <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 overflow-hidden sm:grid-cols-2 md:grid-cols-4">
            {isLoading && <CardSkeleton skeletonList={4} />}
            {data?.[0]?.data.slice(0, 4).map((vehicle: CarProps) => (
              <SingleRide
                _id={vehicle._id}
                key={vehicle._id}
                description={vehicle.description}
                features={vehicle.features}
                vihicle_images={vehicle.vihicle_images}
                vihicle_type={vehicle.vihicle_type}
                vihicle_name={vehicle.vihicle_name}
                transmission_type={vehicle.transmission_type}
                badge={vehicle.badge}
                hire_price={vehicle.hire_price}
                no_of_passengers={vehicle.no_of_passengers}
                fuel_consumption={vehicle.fuel_consumption}
              />
            ))}
          </div>
          {!isLoading && !error && !data?.[0]?.data?.length && (
            <p className="mx-auto text-center text-sm text-gray-600">
              No vehicles have been listed yet. Check back soon for new arrivals.
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

export default Portifolio;
