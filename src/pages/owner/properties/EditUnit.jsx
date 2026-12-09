import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Save,
    Building2,
    AlertCircle,
} from "lucide-react";

import {
    getUnitById,
    updateUnit,
} from "../../../services/unitService";

import "./EditUnit.css";

const EditUnit = () => {
    const { unitId } = useParams();
    const navigate = useNavigate();

    const [unit, setUnit] = useState(null);

    const [form, setForm] = useState({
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
        status: "AVAILABLE",
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        if (!unitId || unitId === "undefined") {
            setError("Invalid unit ID.");
            setLoading(false);
            return;
        }

        loadUnit();
    }, [unitId]);

    const loadUnit = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getUnitById(unitId);

            if (!data?.id) {
                throw new Error(
                    "Invalid unit response received from server."
                );
            }

            setUnit(data);

            setForm({
                unitNumber: data.unitNumber ?? "",
                floorNumber: data.floorNumber ?? "",
                bedrooms: data.bedrooms ?? "",
                bathrooms: data.bathrooms ?? "",
                area: data.area ?? "",
                monthlyRent: data.monthlyRent ?? "",
                securityDeposit: data.securityDeposit ?? "",
                maintenanceCharge: data.maintenanceCharge ?? "",
                parkingAvailable:
                    data.parkingAvailable ?? false,
                balconyAvailable:
                    data.balconyAvailable ?? false,
                status: data.status ?? "AVAILABLE",
            });

        } catch (err) {
            console.error("Failed to load unit:", err);

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to load unit."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value,
        }));

        setError("");
        setSuccess("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!form.unitNumber.trim()) {
            setError("Unit number is required.");
            return;
        }

        if (
            form.monthlyRent === "" ||
            Number(form.monthlyRent) <= 0
        ) {
            setError("Please enter a valid monthly rent.");
            return;
        }

        if (
            form.securityDeposit === "" ||
            Number(form.securityDeposit) < 0
        ) {
            setError("Please enter a valid security deposit.");
            return;
        }

        if (
            form.area !== "" &&
            Number(form.area) < 0
        ) {
            setError("Area cannot be negative.");
            return;
        }

        try {
            setSaving(true);

            const payload = {
                unitNumber: form.unitNumber.trim(),

                floorNumber:
                    form.floorNumber === ""
                        ? null
                        : Number(form.floorNumber),

                bedrooms:
                    form.bedrooms === ""
                        ? null
                        : Number(form.bedrooms),

                bathrooms:
                    form.bathrooms === ""
                        ? null
                        : Number(form.bathrooms),

                area:
                    form.area === ""
                        ? null
                        : Number(form.area),

                monthlyRent: Number(form.monthlyRent),

                securityDeposit:
                    Number(form.securityDeposit),

                maintenanceCharge:
                    form.maintenanceCharge === ""
                        ? null
                        : Number(form.maintenanceCharge),

                parkingAvailable:
                    Boolean(form.parkingAvailable),

                balconyAvailable:
                    Boolean(form.balconyAvailable),

                status: form.status,
            };

            await updateUnit(unitId, payload);

            setSuccess("Unit updated successfully.");

            setTimeout(() => {
                navigate(`/units/${unitId}`);
            }, 700);

        } catch (err) {
            console.error("Failed to update unit:", err);

            setError(
                err?.response?.data?.message ||
                "Unable to update unit."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleBack = () => {
        if (unit?.propertyId) {
            navigate(
                `/properties/${unit.propertyId}/units`
            );
            return;
        }

        navigate(-1);
    };

    if (loading) {
        return (
            <div className="edit-unit-page">

                <div className="edit-unit-loading">
                    Loading unit...
                </div>

            </div>
        );
    }

    if (error && !unit) {
        return (
            <div className="edit-unit-page">

                <div className="edit-unit-error">

                    <AlertCircle size={22} />

                    <div>
                        <strong>
                            Unable to load unit
                        </strong>

                        <p>{error}</p>
                    </div>

                </div>

                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate(-1)}
                >
                    <ArrowLeft size={17} />
                    Go Back
                </button>

            </div>
        );
    }

    return (
        <div className="edit-unit-page">

            {/* HEADER */}

            <div className="edit-unit-header">

                <div className="edit-unit-header-left">

                    <button
                        type="button"
                        className="back-button"
                        onClick={handleBack}
                    >
                        <ArrowLeft size={18} />
                    </button>

                    <div>

                        <div className="edit-unit-title">

                            <Building2 size={23} />

                            <h1>
                                Edit Unit
                            </h1>

                        </div>

                        <p>
                            Update details for Unit{" "}
                            <strong>
                                {unit?.unitNumber || ""}
                            </strong>
                        </p>

                    </div>

                </div>

            </div>


            {/* FORM */}

            <form
                className="edit-unit-form"
                onSubmit={handleSubmit}
            >

                {/* ERROR */}

                {error && (
                    <div className="edit-unit-alert error">

                        <AlertCircle size={19} />

                        <span>{error}</span>

                    </div>
                )}

                {/* SUCCESS */}

                {success && (
                    <div className="edit-unit-alert success">

                        <span>{success}</span>

                    </div>
                )}


                {/* BASIC INFORMATION */}

                <section className="edit-unit-section">

                    <div className="section-heading">

                        <h2>
                            Basic Information
                        </h2>

                        <p>
                            Identify the individual unit.
                        </p>

                    </div>

                    <div className="form-grid">

                        <div className="form-field">

                            <label htmlFor="unitNumber">
                                Unit Number
                                <span>*</span>
                            </label>

                            <input
                                id="unitNumber"
                                name="unitNumber"
                                type="text"
                                value={form.unitNumber}
                                onChange={handleChange}
                                placeholder="e.g. 201"
                                maxLength={50}
                                required
                            />

                        </div>


                        <div className="form-field">

                            <label htmlFor="floorNumber">
                                Floor Number
                            </label>

                            <input
                                id="floorNumber"
                                name="floorNumber"
                                type="number"
                                min="0"
                                value={form.floorNumber}
                                onChange={handleChange}
                                placeholder="e.g. 2"
                            />

                        </div>

                    </div>

                </section>


                {/* UNIT SPECIFICATIONS */}

                <section className="edit-unit-section">

                    <div className="section-heading">

                        <h2>
                            Unit Specifications
                        </h2>

                        <p>
                            Update the physical characteristics
                            of the unit.
                        </p>

                    </div>

                    <div className="form-grid">

                        <div className="form-field">

                            <label htmlFor="bedrooms">
                                Bedrooms / BHK
                            </label>

                            <input
                                id="bedrooms"
                                name="bedrooms"
                                type="number"
                                min="0"
                                value={form.bedrooms}
                                onChange={handleChange}
                                placeholder="e.g. 2"
                            />

                        </div>


                        <div className="form-field">

                            <label htmlFor="bathrooms">
                                Bathrooms
                            </label>

                            <input
                                id="bathrooms"
                                name="bathrooms"
                                type="number"
                                min="0"
                                value={form.bathrooms}
                                onChange={handleChange}
                                placeholder="e.g. 2"
                            />

                        </div>


                        <div className="form-field">

                            <label htmlFor="area">
                                Area (sq.ft)
                            </label>

                            <input
                                id="area"
                                name="area"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.area}
                                onChange={handleChange}
                                placeholder="e.g. 1050"
                            />

                        </div>

                    </div>

                </section>


                {/* FINANCIAL INFORMATION */}

                <section className="edit-unit-section">

                    <div className="section-heading">

                        <h2>
                            Financial Information
                        </h2>

                        <p>
                            Configure rent and unit-related charges.
                        </p>

                    </div>

                    <div className="form-grid">

                        <div className="form-field">

                            <label htmlFor="monthlyRent">
                                Monthly Rent
                                <span>*</span>
                            </label>

                            <input
                                id="monthlyRent"
                                name="monthlyRent"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.monthlyRent}
                                onChange={handleChange}
                                placeholder="e.g. 18000"
                                required
                            />

                        </div>


                        <div className="form-field">

                            <label htmlFor="securityDeposit">
                                Security Deposit
                                <span>*</span>
                            </label>

                            <input
                                id="securityDeposit"
                                name="securityDeposit"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.securityDeposit}
                                onChange={handleChange}
                                placeholder="e.g. 50000"
                                required
                            />

                        </div>


                        <div className="form-field">

                            <label htmlFor="maintenanceCharge">
                                Maintenance Charge
                            </label>

                            <input
                                id="maintenanceCharge"
                                name="maintenanceCharge"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.maintenanceCharge}
                                onChange={handleChange}
                                placeholder="e.g. 2000"
                            />

                        </div>

                    </div>

                </section>


                {/* FEATURES */}

                <section className="edit-unit-section">

                    <div className="section-heading">

                        <h2>
                            Features
                        </h2>

                        <p>
                            Select the facilities available with
                            this unit.
                        </p>

                    </div>

                    <div className="checkbox-grid">

                        <label className="checkbox-card">

                            <input
                                type="checkbox"
                                name="parkingAvailable"
                                checked={
                                    form.parkingAvailable
                                }
                                onChange={handleChange}
                            />

                            <span>
                                Parking Available
                            </span>

                        </label>


                        <label className="checkbox-card">

                            <input
                                type="checkbox"
                                name="balconyAvailable"
                                checked={
                                    form.balconyAvailable
                                }
                                onChange={handleChange}
                            />

                            <span>
                                Balcony Available
                            </span>

                        </label>

                    </div>

                </section>


                {/* STATUS */}

                <section className="edit-unit-section">

                    <div className="section-heading">

                        <h2>
                            Unit Status
                        </h2>

                        <p>
                            Update the current operational status
                            of the unit.
                        </p>

                    </div>

                    <div className="form-field status-field">

                        <label htmlFor="status">
                            Status
                        </label>

                        <select
                            id="status"
                            name="status"
                            value={form.status}
                            onChange={handleChange}
                        >
                            <option value="AVAILABLE">
                                Available
                            </option>

                            <option value="OCCUPIED">
                                Occupied
                            </option>

                            <option value="MAINTENANCE">
                                Maintenance
                            </option>

                            <option value="INACTIVE">
                                Inactive
                            </option>
                        </select>

                    </div>

                </section>


                {/* ACTIONS */}

                <div className="edit-unit-actions">

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleBack}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={saving}
                    >

                        <Save size={17} />

                        {saving
                            ? "Saving..."
                            : "Save Changes"}

                    </button>

                </div>

            </form>

        </div>
    );
};

export default EditUnit;