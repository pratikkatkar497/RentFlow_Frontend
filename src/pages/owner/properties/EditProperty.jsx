
import {
    useEffect,
    useState,
} from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    ArrowLeft,
    Building2,
    Save,
    Loader2,
} from "lucide-react";

import {
    getPropertyById,
    updateProperty,
} from "../../../services/propertyService";

import "./EditProperty.css";


const EditProperty = () => {

    const navigate = useNavigate();

    const { id } = useParams();

    const [formData, setFormData] =
        useState({
            propertyName: "",
            description: "",
            propertyType: "",
            addressLine1: "",
            addressLine2: "",
            city: "",
            state: "",
            country: "",
            postalCode: "",
        });

    const [loading, setLoading] =
        useState(true);

    const [saving, setSaving] =
        useState(false);

    const [error, setError] =
        useState("");

    const [fieldErrors, setFieldErrors] =
        useState({});


    /*
     * =========================================================
     * LOAD PROPERTY
     * =========================================================
     */

    const loadProperty = async () => {

        try {

            setLoading(true);
            setError("");

            const property =
                await getPropertyById(id);

            if (!property?.id) {

                throw new Error(
                    "Invalid property response received from server."
                );
            }

            setFormData({
                propertyName:
                    property.propertyName ?? "",

                description:
                    property.description ?? "",

                propertyType:
                    property.propertyType ?? "",

                addressLine1:
                    property.addressLine1 ?? "",

                addressLine2:
                    property.addressLine2 ?? "",

                city:
                    property.city ?? "",

                state:
                    property.state ?? "",

                country:
                    property.country ?? "",

                postalCode:
                    property.postalCode ?? "",
            });

        } catch (err) {

            console.error(
                "Failed to load property:",
                err
            );

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to load property."
            );

        } finally {

            setLoading(false);
        }
    };


    useEffect(() => {

        if (
            !id ||
            id === "undefined"
        ) {
            setError(
                "Invalid property ID."
            );

            setLoading(false);
            return;
        }

        loadProperty();

    }, [id]);


    /*
     * =========================================================
     * CHANGE
     * =========================================================
     */

    const handleChange = (
        event
    ) => {

        const {
            name,
            value,
        } = event.target;

        setFormData(
            (previous) => ({
                ...previous,
                [name]: value,
            })
        );

        setFieldErrors(
            (previous) => ({
                ...previous,
                [name]: "",
            })
        );

        setError("");
    };


    /*
     * =========================================================
     * VALIDATION
     * =========================================================
     */

    const validateForm = () => {

        const errors = {};

        if (
            !formData.propertyName.trim()
        ) {
            errors.propertyName =
                "Property name is required.";
        }

        if (!formData.propertyType) {
            errors.propertyType =
                "Property type is required.";
        }

        if (
            !formData.addressLine1.trim()
        ) {
            errors.addressLine1 =
                "Address Line 1 is required.";
        }

        if (!formData.city.trim()) {
            errors.city =
                "City is required.";
        }

        if (!formData.state.trim()) {
            errors.state =
                "State is required.";
        }

        if (!formData.country.trim()) {
            errors.country =
                "Country is required.";
        }

        if (
            !/^[0-9]{6}$/.test(
                formData.postalCode.trim()
            )
        ) {
            errors.postalCode =
                "Postal code must contain exactly 6 digits.";
        }

        setFieldErrors(errors);

        return (
            Object.keys(errors).length === 0
        );
    };


    /*
     * =========================================================
     * SUBMIT
     * =========================================================
     */

    const handleSubmit = async (
        event
    ) => {

        event.preventDefault();

        setError("");

        if (!validateForm()) {
            return;
        }

        try {

            setSaving(true);

            const payload = {
                propertyName:
                    formData.propertyName.trim(),

                description:
                    formData.description.trim(),

                propertyType:
                    formData.propertyType,

                addressLine1:
                    formData.addressLine1.trim(),

                addressLine2:
                    formData.addressLine2.trim(),

                city:
                    formData.city.trim(),

                state:
                    formData.state.trim(),

                country:
                    formData.country.trim(),

                postalCode:
                    formData.postalCode.trim(),
            };

            const property =
                await updateProperty(
                    id,
                    payload
                );

            if (!property?.id) {
                throw new Error(
                    "Invalid property response received from server."
                );
            }

            navigate(
                `/properties/${id}`,
                {
                    replace: true,
                }
            );

        } catch (err) {

            console.error(
                "Failed to update property:",
                err
            );

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to update property."
            );

        } finally {

            setSaving(false);
        }
    };


    /*
     * =========================================================
     * LOADING
     * =========================================================
     */

    if (loading) {

        return (
            <section className="edit-property-page">

                <div className="edit-property-loading">
                    Loading property...
                </div>

            </section>
        );
    }


    /*
     * =========================================================
     * ERROR
     * =========================================================
     */

    if (
        error &&
        !formData.propertyName
    ) {

        return (
            <section className="edit-property-page">

                <div className="edit-property-error">

                    <h2>
                        Unable to load property
                    </h2>

                    <p>
                        {error}
                    </p>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={
                            loadProperty
                        }
                    >
                        Try Again
                    </button>

                </div>

            </section>
        );
    }


    return (
        <section className="edit-property-page">

            <div className="edit-property-header">

                <div>

                    <button
                        type="button"
                        className="edit-property-back"
                        onClick={() =>
                            navigate(
                                `/properties/${id}`
                            )
                        }
                    >
                        <ArrowLeft size={18} />
                        Back to Property
                    </button>

                    <div className="edit-property-title">

                        <div className="edit-property-icon">
                            <Building2
                                size={23}
                            />
                        </div>

                        <div>
                            <h1>
                                Edit Property
                            </h1>

                            <p>
                                Update property information.
                            </p>
                        </div>

                    </div>

                </div>

            </div>


            {error && (
                <div className="edit-property-inline-error">
                    {error}
                </div>
            )}


            <form
                className="edit-property-form"
                onSubmit={handleSubmit}
            >

                {/* BASIC */}

                <div className="form-section">

                    <h2>
                        Basic Information
                    </h2>

                    <div className="form-grid">

                        <div className="form-group full-width">

                            <label htmlFor="propertyName">
                                Property Name *
                            </label>

                            <input
                                id="propertyName"
                                name="propertyName"
                                type="text"
                                value={
                                    formData.propertyName
                                }
                                onChange={
                                    handleChange
                                }
                            />

                            {fieldErrors.propertyName && (
                                <small>
                                    {
                                        fieldErrors.propertyName
                                    }
                                </small>
                            )}

                        </div>


                        <div className="form-group full-width">

                            <label htmlFor="description">
                                Description
                            </label>

                            <textarea
                                id="description"
                                name="description"
                                value={
                                    formData.description
                                }
                                onChange={
                                    handleChange
                                }
                                rows="4"
                            />

                        </div>


                        <div className="form-group">

                            <label htmlFor="propertyType">
                                Property Type *
                            </label>

                            <select
                                id="propertyType"
                                name="propertyType"
                                value={
                                    formData.propertyType
                                }
                                onChange={
                                    handleChange
                                }
                            >

                                <option value="">
                                    Select property type
                                </option>

                                <option value="APARTMENT">
                                    Apartment
                                </option>

                                <option value="FLAT">
                                    Flat
                                </option>

                                <option value="VILLA">
                                    Villa
                                </option>

                                <option value="HOUSE">
                                    House
                                </option>

                                <option value="OFFICE">
                                    Office
                                </option>

                                <option value="SHOP">
                                    Shop
                                </option>

                                <option value="WAREHOUSE">
                                    Warehouse
                                </option>

                                <option value="PG">
                                    PG
                                </option>

                            </select>

                            {fieldErrors.propertyType && (
                                <small>
                                    {
                                        fieldErrors.propertyType
                                    }
                                </small>
                            )}

                        </div>

                    </div>

                </div>


                {/* ADDRESS */}

                <div className="form-section">

                    <h2>
                        Address
                    </h2>

                    <div className="form-grid">

                        <div className="form-group full-width">

                            <label htmlFor="addressLine1">
                                Address Line 1 *
                            </label>

                            <input
                                id="addressLine1"
                                name="addressLine1"
                                value={
                                    formData.addressLine1
                                }
                                onChange={
                                    handleChange
                                }
                            />

                            {fieldErrors.addressLine1 && (
                                <small>
                                    {
                                        fieldErrors.addressLine1
                                    }
                                </small>
                            )}

                        </div>


                        <div className="form-group full-width">

                            <label htmlFor="addressLine2">
                                Address Line 2
                            </label>

                            <input
                                id="addressLine2"
                                name="addressLine2"
                                value={
                                    formData.addressLine2
                                }
                                onChange={
                                    handleChange
                                }
                            />

                        </div>


                        <div className="form-group">

                            <label htmlFor="city">
                                City *
                            </label>

                            <input
                                id="city"
                                name="city"
                                value={
                                    formData.city
                                }
                                onChange={
                                    handleChange
                                }
                            />

                            {fieldErrors.city && (
                                <small>
                                    {
                                        fieldErrors.city
                                    }
                                </small>
                            )}

                        </div>


                        <div className="form-group">

                            <label htmlFor="state">
                                State *
                            </label>

                            <input
                                id="state"
                                name="state"
                                value={
                                    formData.state
                                }
                                onChange={
                                    handleChange
                                }
                            />

                            {fieldErrors.state && (
                                <small>
                                    {
                                        fieldErrors.state
                                    }
                                </small>
                            )}

                        </div>


                        <div className="form-group">

                            <label htmlFor="country">
                                Country *
                            </label>

                            <input
                                id="country"
                                name="country"
                                value={
                                    formData.country
                                }
                                onChange={
                                    handleChange
                                }
                            />

                            {fieldErrors.country && (
                                <small>
                                    {
                                        fieldErrors.country
                                    }
                                </small>
                            )}

                        </div>


                        <div className="form-group">

                            <label htmlFor="postalCode">
                                Postal Code *
                            </label>

                            <input
                                id="postalCode"
                                name="postalCode"
                                inputMode="numeric"
                                maxLength="6"
                                value={
                                    formData.postalCode
                                }
                                onChange={
                                    handleChange
                                }
                            />

                            {fieldErrors.postalCode && (
                                <small>
                                    {
                                        fieldErrors.postalCode
                                    }
                                </small>
                            )}

                        </div>

                    </div>

                </div>


                {/* FOOTER */}

                <div className="edit-property-footer">

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() =>
                            navigate(
                                `/properties/${id}`
                            )
                        }
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={saving}
                    >
                        {saving ? (
                            <>
                                <Loader2
                                    size={17}
                                    className="edit-property-spinner"
                                />
                                Saving...
                            </>
                        ) : (
                            <>
                                <Save size={17} />
                                Save Changes
                            </>
                        )}
                    </button>

                </div>

            </form>

        </section>
    );
};


export default EditProperty;

