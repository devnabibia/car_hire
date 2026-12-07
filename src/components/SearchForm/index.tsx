import { Formik, Form, ErrorMessage, Field } from "formik";
import * as Yup from "yup";
import { make } from "../../Types";
import { Spinner } from "../Loaders";
import { useNavigate } from "react-router";

const SearchForm = ({ isLoading }: { isLoading: boolean }) => {
  const navigate = useNavigate();

  const goToVehicles = (values: {
    car_name: string;
    car_type: string;
    transmission_type: string;
    min_price: string;
    max_price: string;
  }) => {
    const params = new URLSearchParams();
    Object.entries(values).forEach(([key, value]) => {
      if (value.trim()) params.set(key, value.trim());
    });
    navigate({ pathname: "/cars", search: params.toString() });
  };

  return (
    <aside className="h-full w-full rounded-md border bg-white px-4 py-8 shadow-sm">
      <Formik
        initialValues={{
          car_name: "",
          car_type: "",
          transmission_type: "",
          min_price: "",
          max_price: "",
        }}
        validationSchema={Yup.object({
          car_name: Yup.string().trim(),
          transmission_type: Yup.string().oneOf(["", "manual", "automatic"]),
          min_price: Yup.number()
            .transform((value, originalValue) => originalValue === "" ? undefined : value)
            .min(0, "Minimum price cannot be negative."),
          max_price: Yup.number()
            .transform((value, originalValue) => originalValue === "" ? undefined : value)
            .min(0, "Maximum price cannot be negative.")
            .when("min_price", ([minPrice], schema) =>
              minPrice !== undefined && minPrice !== ""
                ? schema.min(Number(minPrice), "Maximum price must be at least the minimum price.")
                : schema
            ),
        })}
        onSubmit={(values, { setSubmitting }) => {
          goToVehicles(values);
          setSubmitting(false);
        }}
      >
        {({ resetForm, isSubmitting }) => (
          <Form className="mx-auto max-w-sm">
            <h2 className="mb-6 text-left text-lg font-semibold text-gray-950">
              Find a vehicle
            </h2>

            <div className="mb-5">
              <label htmlFor="car_name" className="mb-2 block text-start text-sm font-medium text-gray-900">
                Vehicle name
              </label>
              <Field
                id="car_name"
                name="car_name"
                type="text"
                className="block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary focus:ring-primary"
                placeholder="e.g. Toyota Premio"
              />
            </div>

            <div className="mb-5">
              <label htmlFor="car_type" className="mb-2 block text-start text-sm font-medium text-gray-900">
                Vehicle type
              </label>
              <Field
                as="select"
                id="car_type"
                name="car_type"
                className="block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary focus:ring-primary"
              >
                <option value="">All vehicle types</option>
                {make.map((carMake) => (
                  <option key={carMake} value={carMake}>{carMake}</option>
                ))}
              </Field>
            </div>

            <div className="mb-5">
              <label htmlFor="transmission_type" className="mb-2 block text-start text-sm font-medium text-gray-900">
                Transmission
              </label>
              <Field
                as="select"
                id="transmission_type"
                name="transmission_type"
                className="block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary focus:ring-primary"
              >
                <option value="">Any transmission</option>
                <option value="manual">Manual</option>
                <option value="automatic">Automatic</option>
              </Field>
              <p className="mt-1 text-left text-xs text-red-600">
                <ErrorMessage name="transmission_type" />
              </p>
            </div>

            <div className="mb-5">
              <label className="mb-2 block text-start text-sm font-medium text-gray-900">
                Daily price range (KES)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Field
                    id="min_price"
                    type="number"
                    min="0"
                    name="min_price"
                    className="block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-sm text-gray-900"
                    placeholder="Min"
                  />
                  <p className="mt-1 text-left text-xs text-red-600"><ErrorMessage name="min_price" /></p>
                </div>
                <div>
                  <Field
                    id="max_price"
                    type="number"
                    min="0"
                    name="max_price"
                    className="block w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 text-sm text-gray-900"
                    placeholder="Max"
                  />
                  <p className="mt-1 text-left text-xs text-red-600"><ErrorMessage name="max_price" /></p>
                </div>
              </div>
            </div>

            <button
              disabled={isLoading || isSubmitting}
              type="submit"
              className="w-full rounded-md border-2 border-transparent bg-primary px-6 py-2 text-white transition-colors duration-300 hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? <Spinner height={14} width={2} color="white" /> : "Apply filters"}
            </button>

            <button
              type="button"
              className="mt-2.5 w-full rounded-md border-2 border-primary px-6 py-2 text-gray-900 hover:bg-gray-50"
              onClick={() => {
                resetForm();
                navigate("/cars");
              }}
            >
              Clear filters
            </button>
          </Form>
        )}
      </Formik>
    </aside>
  );
};

export default SearchForm;
