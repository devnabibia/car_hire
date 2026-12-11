import { range } from "../../assets/images";
import Button from "../Button";
import CustomLink from "../CustomLink";
import { useContext } from "react";
import { AuthModalContext } from "../../Context/AuthModalToggleContext";

const Hero: React.FC = () => {
  const { toggleAuthModal }: any = useContext(AuthModalContext);

  return (
    <section className="relative w-full md:mt-44 mt-32">
      <div className="max-w-7xl md:mx-auto flex md:flex-row justify-between mx-4 flex-col gap-10">
        <div className="flex relative z-30 flex-col items-start md:gap-8 gap-4">
          <div className="flex flex-row items-center justify-center gap-1">
            <hr className="w-6 bg-gray-900 h-0.5" />
            <p className="text-gray-900">Welcome to Car Hire</p>
          </div>
          <h1 className="text-gray-950 max-w-sm md:max-w-xl font-bold text-3xl md:text-5xl leading-normal text-start">
            Find Your Next Mazda. Book Your Ride Across Kenya.
          </h1>
          <p className="text-gray-700 lg:max-w-xl max-w-sm text-start text-sm lg:text-base">
            Explore the latest Mazda favourites, from the CX-5 and CX-60 to the
            CX-30, Mazda3 and more. Compare available vehicles and book directly
            with their owners.
          </p>
          <div className="flex flex-row gap-4 w-full max-w-sm">
            <CustomLink variant="filled" text="Browse Vehicles" to="/cars" />
            <Button
              theme="outlined"
              text="Become A Partner"
              onClick={toggleAuthModal}
            />
          </div>
        </div>
        <div className="w-full md:max-w-xl">
          <img
            alt="Vehicle available for hire"
            src={range}
            className="w-full h-full object-cover rounded-xl"
          />
        </div>
      </div>
    </section>
  );
};

export default Hero;
