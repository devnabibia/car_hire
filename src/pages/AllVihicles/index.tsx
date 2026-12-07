import Main from "../../components/Layouts/Main";
import { useEffect, useState } from "react";
import CustomLink from "../../components/CustomLink";
import { FaAngleRight } from "react-icons/fa";
import SingleRide from "../../components/Portfolio/SingleRide";
import { CardSkeleton } from "../../components/Loaders";
import SearchForm from "../../components/SearchForm";
import { useSearchParams, useLocation } from "react-router-dom";
import { useGetVihiclesByParamsQuery } from "../../features/api/apiSlice";
import { CarProps } from "../../Types";
import useRtkErrors from "../../CustomHooks/RtkErrors";
import PaginationFooter from "../Dashboard/PaginationFooter";

const PAGE_SIZE = 12;

const Catalogue: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState<string>("1");
  const { pathname } = useLocation();

  const { data, isLoading, error } = useGetVihiclesByParamsQuery({
    car_name: searchParams.get("car_name"),
    car_type: searchParams.get("car_type"),
    transmission_type: searchParams.get("transmission_type"),
    min_price: searchParams.get("min_price"),
    max_price: searchParams.get("max_price"),
    page,
    limit: String(PAGE_SIZE),
  });

  const errorMsg = useRtkErrors(error);
  const vehicles: CarProps[] = data?.[0]?.data ?? [];
  const totalDocs = Number(data?.[0]?.tatalDocs ?? 0);
  const pageCount = Math.ceil(totalDocs / PAGE_SIZE);

  useEffect(() => {
    setPage("1");
  }, [searchParams]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname, searchParams, page]);

  const handlePageClick = ({ selected }: { selected: number }) => {
    setPage(String(selected + 1));
  };

  return (
    <Main>
      <section className="mx-4 my-32 max-w-7xl md:mx-auto">
        <div className="my-4 flex w-full flex-row items-center justify-between gap-2">
          <CustomLink to="/" text="Home" variant="unfilled" />
          <span><FaAngleRight /></span>
          <p className="w-full text-left text-md">Available vehicles</p>
        </div>

        <div className="mt-10 grid w-full grid-cols-1 gap-8 overflow-hidden sm:grid-cols-2 md:grid-cols-4">
          <SearchForm isLoading={isLoading} />

          {vehicles.map((vehicle) => (
            <SingleRide
              key={vehicle._id}
              _id={vehicle._id}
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

          {isLoading && <CardSkeleton skeletonList={PAGE_SIZE} />}

          {!isLoading && error && (
            <div className="col-span-full py-12 text-center text-red-700">
              {errorMsg || "We could not load vehicles. Please try again."}
            </div>
          )}

          {!isLoading && !error && vehicles.length === 0 && (
            <div className="col-span-full rounded-lg border border-dashed p-10 text-center">
              <h2 className="text-lg font-semibold text-gray-900">No vehicles found</h2>
              <p className="mt-2 text-sm text-gray-600">
                Try changing or clearing your filters to see more vehicles.
              </p>
            </div>
          )}
        </div>

        {!isLoading && !error && pageCount > 1 && (
          <PaginationFooter
            handlePageClick={handlePageClick}
            pageCount={pageCount}
            docsLength={vehicles.length}
            totalDocs={totalDocs}
          />
        )}
      </section>
    </Main>
  );
};

export default Catalogue;
