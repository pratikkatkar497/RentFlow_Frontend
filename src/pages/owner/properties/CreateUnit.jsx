import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Building2,
    Loader2,
    Save,
} from "lucide-react";

import { getPropertyById } from "../../../services/propertyService";
import { createUnit } from "../../../services/unitService";

import "./CreateUnit.css";


const CreateUnit = () => {

    const { id: propertyId } = useParams();
    const navigate = useNavigate();

    const [property, setProperty] = useState(null);

    const [formData, setFormData] = useState({
        unitNumber: "",
        floorNumber: "",
        bedrooms: "",
        bathrooms: "",
        area: "",
        monthlyRent: "",
        securityDeposit: "",
        maintenanceCharge: "",
        parkingAvailable: false,
        balconyAvailable: false,
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});


    useEffect(() => {

        const loadProperty = async () => {

            try {

                setLoading(true);
                setError("");

                const response =
                    await getPropertyById(propertyId);

                setProperty(
                    response?.data ??
                    response
                );

            } catch (err) {

                console.error(
                    "Failed to load property:",
                    err
                );

                setError(
                    err?.response?.data?.message ||
                    "Unable to load property."
                );

            } finally {

                setLoading(false);
            }
        };

        loadProperty();

    }, [propertyId]);


    const handleChange = (event) => {

        const {
            name,
            value,
            type,
            checked,
        } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]:
                type === "checkbox"
                    ? checked
                    : value,
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [name]: "",
        }));

        setError("");
    };


    const validateForm = () => {

        const errors = {};

        const unitNumber =
            formData.unitNumber.trim();

        if (!unitNumber) {

            errors.unitNumber =
                "Unit number is required.";

        } else if (unitNumber.length > 50) {

            errors.unitNumber =
                "Unit number cannot exceed 50 characters.";

        } else if (
            !/^[A-Za-z0-9][A-Za-z0-9\-\/ ]*$/.test(
                unitNumber
            )
        ) {

            errors.unitNumber =
                "Unit number contains invalid characters.";
        }


        if (
            formData.floorNumber !== "" &&
            (
                !Number.isInteger(
                    Number(formData.floorNumber)
                ) ||
                Number(formData.floorNumber) < 0
            )
        ) {

            errors.floorNumber =
                "Floor number must be 0 or greater.";
        }


        if (
            formData.bedrooms !== "" &&
            (
                !Number.isInteger(
                    Number(formData.bedrooms)
                ) ||
                Number(formData.bedrooms) < 0
            )
        ) {

            errors.bedrooms =
                "Bedrooms must be 0 or greater.";
        }


        if (
            formData.bathrooms !== "" &&
            (
                !Number.isInteger(
                    Number(formData.bathrooms)
                ) ||
                Number(formData.bathrooms) < 0
            )
        ) {

            errors.bathrooms =
                "Bathrooms must be 0 or greater.";
        }


        if (!formData.area) {

            errors.area =
                "Area is required.";

        } else if (
            Number(formData.area) <= 0
        ) {

            errors.area =
                "Area must be greater than 0.";
        }


        if (!formData.monthlyRent) {

            errors.monthlyRent =
                "Monthly rent is required.";

        } else if (
            Number(formData.monthlyRent) <= 0
        ) {

            errors.monthlyRent =
                "Monthly rent must be greater than 0.";
        }


        if (
            formData.securityDeposit !== "" &&
            Number(formData.securityDeposit) < 0
        ) {

            errors.securityDeposit =
                "Security deposit cannot be negative.";
        }


        if (
            formData.maintenanceCharge !== "" &&
            Number(formData.maintenanceCharge) < 0
        ) {

            errors.maintenanceCharge =
                "Maintenance charge cannot be negative.";
        }


        setFieldErrors(errors);

        return Object.keys(errors).length === 0;
    };


    const handleSubmit = async (event) => {

        event.preventDefault();

        if (!validateForm()) {
            return;
        }

        try {

            setSaving(true);
            setError("");

            const payload = {
                unitNumber:
                    formData.unitNumber.trim(),

                floorNumber:
                    formData.floorNumber === ""
                        ? null
                        : Number(formData.floorNumber),

                bedrooms:
                    formData.bedrooms === ""
                        ? null
                        : Number(formData.bedrooms),

                bathrooms:
                    formData.bathrooms === ""
                        ? null
                        : Number(formData.bathrooms),

                area:
                    Number(formData.area),

                monthlyRent:
                    Number(formData.monthlyRent),

                securityDeposit:
                    formData.securityDeposit === ""
                        ? 0
                        : Number(formData.securityDeposit),

                maintenanceCharge:
                    formData.maintenanceCharge === ""
                        ? 0
                        : Number(formData.maintenanceCharge),

                parkingAvailable:
                    formData.parkingAvailable,

                balconyAvailable:
                    formData.balconyAvailable,
            };


            await createUnit(
                propertyId,
                payload
            );


            navigate(
                `/properties/${propertyId}/units`,
                {
                    replace: true,
                    state: {
                        success:
                            "Unit created successfully.",
                    },
                }
            );

        } catch (err) {

            console.error(
                "Failed to create unit:",
                err
            );

            const responseData =
                err?.response?.data;

            if (
                responseData?.errors &&
                typeof responseData.errors === "object"
            ) {

                setFieldErrors(
                    responseData.errors
                );

            }

            setError(
                responseData?.message ||
                "Unable to create unit. Please try again."
            );

        } finally {

            setSaving(false);
        }
    };


    if (loading) {

        return (
            <div className="create-unit-page">

                <div className="create-unit-loading">

                    <Loader2
                        size={28}
                        className="create-unit-spinner"
                    />

                    <p>
                        Loading property...
                    </p>

                </div>

            </div>
        );
    }


    if (error && !property) {

        return (
            <div className="create-unit-page">

                <div className="create-unit-error">

                    <h2>
                        Unable to Load Property
                    </h2>

                    <p>
                        {error}
                    </p>

                    <button
                        type="button"
                        className="create-unit-secondary-button"
                        onClick={() =>
                            navigate(
                                `/properties/${propertyId}/units`
                            )
                        }
                    >
                        <ArrowLeft size={17} />
                        Back to Units
                    </button>

                </div>

            </div>
        );
    }


    return (
        <section className="create-unit-page">

            {/* ================= HEADER ================= */}

            <div className="create-unit-header">

                <div>

                    <button
                        type="button"
                        className="create-unit-back-button"
                        onClick={() =>
                            navigate(
                                `/properties/${propertyId}/units`
                            )
                        }
                    >
                        <ArrowLeft size={17} />
                        Back to Units
                    </button>


                    <div className="create-unit-title-row">

                        <div className="create-unit-title-icon">
                            <Building2 size={22} />
                        </div>

                        <div>

                            <h1>
                                Add Unit
                            </h1>

                            <p>
                                Add a new unit to{" "}
                                <strong>
                                    {property?.propertyName ||
                                        "this property"}
                                </strong>
                            </p>

                        </div>

                    </div>

                </div>

            </div>


            {/* ================= FORM ================= */}

            <form
                className="create-unit-form"
                onSubmit={handleSubmit}
            >

                {error && (

                    <div className="create-unit-alert">
                        {error}
                    </div>

                )}


                {/* ================= BASIC INFORMATION ================= */}

                <div className="create-unit-section">

                    <div className="create-unit-section-header">

                        <h2>
                            Basic Information
                        </h2>

                        <p>
                            Enter the unit identification
                            and location details.
                        </p>

                    </div>


                    <div className="create-unit-grid">

                        <div className="create-unit-field">

                            <label htmlFor="unitNumber">
                                Unit Number
                                <span>*</span>
                            </label>

                            <input
                                id="unitNumber"
                                name="unitNumber"
                                type="text"
                                value={formData.unitNumber}
                                onChange={handleChange}
                                placeholder="e.g. 201, A-101"
                                maxLength={50}
                            />

                            {fieldErrors.unitNumber && (
                                <small className="field-error">
                                    {fieldErrors.unitNumber}
                                </small>
                            )}

                        </div>


                        <div className="create-unit-field">

                            <label htmlFor="floorNumber">
                                Floor Number
                            </label>

                            <input
                                id="floorNumber"
                                name="floorNumber"
                                type="number"
                                min="0"
                                step="1"
                                value={formData.floorNumber}
                                onChange={handleChange}
                                placeholder="e.g. 2"
                            />

                            {fieldErrors.floorNumber && (
                                <small className="field-error">
                                    {fieldErrors.floorNumber}
                                </small>
                            )}

                        </div>

                    </div>

                </div>


                {/* ================= PROPERTY DETAILS ================= */}

                <div className="create-unit-section">

                    <div className="create-unit-section-header">

                        <h2>
                            Unit Details
                        </h2>

                        <p>
                            Specify the size and room
                            configuration of the unit.
                        </p>

                    </div>


                    <div className="create-unit-grid">

                        <div className="create-unit-field">

                            <label htmlFor="bedrooms">
                                Bedrooms
                            </label>

                            <input
                                id="bedrooms"
                                name="bedrooms"
                                type="number"
                                min="0"
                                step="1"
                                value={formData.bedrooms}
                                onChange={handleChange}
                                placeholder="e.g. 2"
                            />

                            {fieldErrors.bedrooms && (
                                <small className="field-error">
                                    {fieldErrors.bedrooms}
                                </small>
                            )}

                        </div>


                        <div className="create-unit-field">

                            <label htmlFor="bathrooms">
                                Bathrooms
                            </label>

                            <input
                                id="bathrooms"
                                name="bathrooms"
                                type="number"
                                min="0"
                                step="1"
                                value={formData.bathrooms}
                                onChange={handleChange}
                                placeholder="e.g. 2"
                            />

                            {fieldErrors.bathrooms && (
                                <small className="field-error">
                                    {fieldErrors.bathrooms}
                                </small>
                            )}

                        </div>


                        <div className="create-unit-field">

                            <label htmlFor="area">
                                Area (sq. ft.)
                                <span>*</span>
                            </label>

                            <input
                                id="area"
                                name="area"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={formData.area}
                                onChange={handleChange}
                                placeholder="e.g. 1050"
                            />

                            {fieldErrors.area && (
                                <small className="field-error">
                                    {fieldErrors.area}
                                </small>
                            )}

                        </div>

                    </div>

                </div>


                {/* ================= FINANCIAL ================= */}

                <div className="create-unit-section">

                    <div className="create-unit-section-header">

                        <h2>
                            Financial Details
                        </h2>

                        <p>
                            Configure the rent and charges
                            for this unit.
                        </p>

                    </div>


                    <div className="create-unit-grid">

                        <div className="create-unit-field">

                            <label htmlFor="monthlyRent">
                                Monthly Rent
                                <span>*</span>
                            </label>

                            <div className="input-with-prefix">

                                <span>
                                    ₹
                                </span>

                                <input
                                    id="monthlyRent"
                                    name="monthlyRent"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={formData.monthlyRent}
                                    onChange={handleChange}
                                    placeholder="18000"
                                />

                            </div>

                            {fieldErrors.monthlyRent && (
                                <small className="field-error">
                                    {fieldErrors.monthlyRent}
                                </small>
                            )}

                        </div>


                        <div className="create-unit-field">

                            <label htmlFor="securityDeposit">
                                Security Deposit
                            </label>

                            <div className="input-with-prefix">

                                <span>
                                    ₹
                                </span>

                                <input
                                    id="securityDeposit"
                                    name="securityDeposit"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={
                                        formData.securityDeposit
                                    }
                                    onChange={handleChange}
                                    placeholder="50000"
                                />

                            </div>

                            {fieldErrors.securityDeposit && (
                                <small className="field-error">
                                    {
                                        fieldErrors
                                            .securityDeposit
                                    }
                                </small>
                            )}

                        </div>


                        <div className="create-unit-field">

                            <label htmlFor="maintenanceCharge">
                                Maintenance Charge
                            </label>

                            <div className="input-with-prefix">

                                <span>
                                    ₹
                                </span>

                                <input
                                    id="maintenanceCharge"
                                    name="maintenanceCharge"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={
                                        formData.maintenanceCharge
                                    }
                                    onChange={handleChange}
                                    placeholder="2000"
                                />

                            </div>

                            {fieldErrors.maintenanceCharge && (
                                <small className="field-error">
                                    {
                                        fieldErrors
                                            .maintenanceCharge
                                    }
                                </small>
                            )}

                        </div>

                    </div>

                </div>


                {/* ================= FEATURES ================= */}

                <div className="create-unit-section">

                    <div className="create-unit-section-header">

                        <h2>
                            Features
                        </h2>

                        <p>
                            Select the features available
                            in this unit.
                        </p>

                    </div>


                    <div className="create-unit-features">

                        <label className="feature-checkbox">

                            <input
                                type="checkbox"
                                name="parkingAvailable"
                                checked={
                                    formData.parkingAvailable
                                }
                                onChange={handleChange}
                            />

                            <span className="custom-checkbox">
                                ✓
                            </span>

                            <span>
                                Parking Available
                            </span>

                        </label>


                        <label className="feature-checkbox">

                            <input
                                type="checkbox"
                                name="balconyAvailable"
                                checked={
                                    formData.balconyAvailable
                                }
                                onChange={handleChange}
                            />

                            <span className="custom-checkbox">
                                ✓
                            </span>

                            <span>
                                Balcony Available
                            </span>

                        </label>

                    </div>

                </div>


                {/* ================= FOOTER ================= */}

                <div className="create-unit-form-footer">

                    <button
                        type="button"
                        className="create-unit-secondary-button"
                        onClick={() =>
                            navigate(
                                `/properties/${propertyId}/units`
                            )
                        }
                        disabled={saving}
                    >
                        Cancel
                    </button>


                    <button
                        type="submit"
                        className="create-unit-primary-button"
                        disabled={saving}
                    >

                        {saving ? (
                            <>
                                <Loader2
                                    size={17}
                                    className="create-unit-spinner"
                                />
                                Creating...
                            </>
                        ) : (
                            <>
                                <Save size={17} />
                                Create Unit
                            </>
                        )}

                    </button>

                </div>

            </form>

        </section>
    );
};


export default CreateUnit;