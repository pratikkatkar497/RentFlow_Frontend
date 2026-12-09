
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { createLease } from "../../../services/leaseService";
import { getProperties } from "../../../services/propertyService";
import { getTenants } from "../../../services/tenantService";
import { getUnitsByProperty } from "../../../services/unitService";

import "./CreateLease.css";

const extractList = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.content)) return response.content;
    if (Array.isArray(response?.data?.content)) {
        return response.data.content;
    }
    return [];
};

const CreateLease = () => {
    const navigate = useNavigate();

    const [properties, setProperties] = useState([]);
    const [units, setUnits] = useState([]);
    const [tenants, setTenants] = useState([]);

    const [formData, setFormData] = useState({
        propertyId: "",
        unitId: "",
        tenantId: "",
        monthlyRent: "",
        securityDeposit: "",
        startDate: "",
        endDate: ""
    });

    const [loading, setLoading] = useState(true);
    const [loadingUnits, setLoadingUnits] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [validationErrors, setValidationErrors] = useState({});

    useEffect(() => {
        const loadFormData = async () => {
            try {
                setLoading(true);
                setError("");

                const [propertyResponse, tenantResponse] =
                    await Promise.all([
                        getProperties({ page: 0, size: 100 }),
                        getTenants()
                    ]);

                // Availability is determined at the UNIT level.
                setProperties(extractList(propertyResponse));
                setTenants(extractList(tenantResponse));
            } catch (err) {
                console.error("Failed to load lease data:", err);
                setError(
                    err.response?.data?.message ||
                    "Failed to load properties and tenants."
                );
            } finally {
                setLoading(false);
            }
        };

        loadFormData();
    }, []);

    const selectedUnit = units.find(
        (unit) => String(unit.id) === String(formData.unitId)
    );

    // Only show active tenants assigned to this exact unit.
    const availableTenants = tenants.filter((tenant) => {
        const tenantUnitId = tenant.unitId ?? tenant.unit?.id;

        return (
            tenant.status === "ACTIVE" &&
            String(tenant.propertyId) === String(formData.propertyId) &&
            String(tenantUnitId) === String(formData.unitId)
        );
    });

    const handlePropertyChange = async (e) => {
        const propertyId = e.target.value;

        setError("");
        setValidationErrors({});

        setFormData((previous) => ({
            ...previous,
            propertyId,
            unitId: "",
            tenantId: "",
            monthlyRent: "",
            securityDeposit: ""
        }));

        setUnits([]);

        if (!propertyId) return;

        try {
            setLoadingUnits(true);

            const response = await getUnitsByProperty(propertyId);
            const unitList = extractList(response);

            setUnits(
                unitList.filter(
                    (unit) => unit.status === "AVAILABLE"
                )
            );
        } catch (err) {
            console.error("Failed to load units:", err);
            setError(
                err.response?.data?.message ||
                "Could not load units for this property."
            );
        } finally {
            setLoadingUnits(false);
        }
    };

    const handleUnitChange = (e) => {
        const unitId = e.target.value;

        const unit = units.find(
            (item) => String(item.id) === String(unitId)
        );

        setFormData((previous) => ({
            ...previous,
            unitId,
            tenantId: "",
            monthlyRent: unit?.monthlyRent ?? "",
            securityDeposit: unit?.securityDeposit ?? ""
        }));

        setValidationErrors((previous) => ({
            ...previous,
            unitId: "",
            tenantId: "",
            monthlyRent: "",
            securityDeposit: ""
        }));

        setError("");
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setValidationErrors((previous) => ({
            ...previous,
            [name]: ""
        }));

        setError("");
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.propertyId) {
            errors.propertyId = "Please select a property.";
        }

        if (!formData.unitId) {
            errors.unitId = "Please select an available unit.";
        }

        if (!formData.tenantId) {
            errors.tenantId =
                "Please select a tenant assigned to this unit.";
        }

        if (
            formData.monthlyRent === "" ||
            Number(formData.monthlyRent) <= 0
        ) {
            errors.monthlyRent =
                "The selected unit must have a valid monthly rent.";
        }

        if (
            formData.securityDeposit === "" ||
            Number(formData.securityDeposit) < 0
        ) {
            errors.securityDeposit =
                "The selected unit must have a valid security deposit.";
        }

        if (!formData.startDate) {
            errors.startDate = "Start date is required.";
        }

        if (!formData.endDate) {
            errors.endDate = "End date is required.";
        }

        if (
            formData.startDate &&
            formData.endDate &&
            formData.endDate <= formData.startDate
        ) {
            errors.endDate = "End date must be after start date.";
        }

        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        try {
            setSubmitting(true);
            setError("");

            const requestData = {
                unitId: Number(formData.unitId),
                tenantId: Number(formData.tenantId),
                monthlyRent: Number(formData.monthlyRent),
                securityDeposit: Number(formData.securityDeposit),
                startDate: formData.startDate,
                endDate: formData.endDate
            };

            await createLease(requestData);
            navigate("/leases");
        } catch (err) {
            console.error("Failed to create lease:", err);
            setError(
                err.response?.data?.message ||
                "Failed to create lease."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancel = () => navigate("/leases");

    if (loading) {
        return (
            <div className="create-lease-page">
                <div className="create-lease-loading">
                    Loading properties and tenants...
                </div>
            </div>
        );
    }

    return (
        <div className="create-lease-page">
            <div className="create-lease-header">
                <div>
                    <button
                        type="button"
                        className="back-btn"
                        onClick={handleCancel}
                    >
                        ← Back to Leases
                    </button>

                    <h1>Create Lease</h1>
                    <p>
                        Select a property, available unit, and its tenant.
                        Rent and deposit are fetched automatically.
                    </p>
                </div>
            </div>

            {error && (
                <div className="create-lease-error">{error}</div>
            )}

            <form
                className="create-lease-form"
                onSubmit={handleSubmit}
            >
                <div className="form-section">
                    <div className="section-heading">
                        <h2>Property and Tenant</h2>
                        <p>Select the unit to be included in the lease.</p>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="propertyId">
                                Property <span>*</span>
                            </label>

                            <select
                                id="propertyId"
                                value={formData.propertyId}
                                onChange={handlePropertyChange}
                            >
                                <option value="">Select property</option>

                                {properties.map((property) => (
                                    <option
                                        key={property.id}
                                        value={property.id}
                                    >
                                        {property.propertyName}
                                        {property.city
                                            ? ` — ${property.city}`
                                            : ""}
                                    </option>
                                ))}
                            </select>

                            {validationErrors.propertyId && (
                                <small className="field-error">
                                    {validationErrors.propertyId}
                                </small>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="unitId">
                                Unit <span>*</span>
                            </label>

                            <select
                                id="unitId"
                                value={formData.unitId}
                                onChange={handleUnitChange}
                                disabled={
                                    !formData.propertyId || loadingUnits
                                }
                            >
                                <option value="">
                                    {loadingUnits
                                        ? "Loading units..."
                                        : !formData.propertyId
                                            ? "Select property first"
                                            : "Select available unit"}
                                </option>

                                {units.map((unit) => (
                                    <option
                                        key={unit.id}
                                        value={unit.id}
                                    >
                                        Unit {unit.unitNumber}
                                        {unit.floorNumber != null
                                            ? ` — Floor ${unit.floorNumber}`
                                            : ""}
                                    </option>
                                ))}
                            </select>

                            {formData.propertyId &&
                                !loadingUnits &&
                                units.length === 0 && (
                                    <small className="field-warning">
                                        No available units were found for
                                        this property.
                                    </small>
                                )}

                            {validationErrors.unitId && (
                                <small className="field-error">
                                    {validationErrors.unitId}
                                </small>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="tenantId">
                                Tenant <span>*</span>
                            </label>

                            <select
                                id="tenantId"
                                name="tenantId"
                                value={formData.tenantId}
                                onChange={handleChange}
                                disabled={!formData.unitId}
                            >
                                <option value="">
                                    {formData.unitId
                                        ? "Select tenant"
                                        : "Select unit first"}
                                </option>

                                {availableTenants.map((tenant) => (
                                    <option
                                        key={tenant.id}
                                        value={tenant.id}
                                    >
                                        {tenant.firstName} {tenant.lastName}
                                    </option>
                                ))}
                            </select>

                            {formData.unitId &&
                                availableTenants.length === 0 && (
                                    <small className="field-warning">
                                        No active tenant is assigned to
                                        this unit.
                                    </small>
                                )}

                            {validationErrors.tenantId && (
                                <small className="field-error">
                                    {validationErrors.tenantId}
                                </small>
                            )}
                        </div>
                    </div>
                </div>

                <div className="form-section">
                    <div className="section-heading">
                        <h2>Financial Details</h2>
                        <p>
                            These values come from the selected unit's
                            saved details.
                        </p>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="monthlyRent">
                                Monthly Rent <span>*</span>
                            </label>

                            <div className="input-with-prefix">
                                <span>₹</span>
                                <input
                                    id="monthlyRent"
                                    name="monthlyRent"
                                    type="number"
                                    value={formData.monthlyRent}
                                    readOnly
                                    placeholder="Select a unit first"
                                />
                            </div>

                            {validationErrors.monthlyRent && (
                                <small className="field-error">
                                    {validationErrors.monthlyRent}
                                </small>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="securityDeposit">
                                Security Deposit <span>*</span>
                            </label>

                            <div className="input-with-prefix">
                                <span>₹</span>
                                <input
                                    id="securityDeposit"
                                    name="securityDeposit"
                                    type="number"
                                    value={formData.securityDeposit}
                                    readOnly
                                    placeholder="Select a unit first"
                                />
                            </div>

                            {validationErrors.securityDeposit && (
                                <small className="field-error">
                                    {validationErrors.securityDeposit}
                                </small>
                            )}
                        </div>
                    </div>

                    {selectedUnit && (
                        <small>
                            Amounts loaded from Unit {selectedUnit.unitNumber}.
                            To change them, update the unit's details first.
                        </small>
                    )}
                </div>

                <div className="form-section">
                    <div className="section-heading">
                        <h2>Lease Period</h2>
                        <p>Define the agreement start and end dates.</p>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="startDate">
                                Start Date <span>*</span>
                            </label>

                            <input
                                id="startDate"
                                name="startDate"
                                type="date"
                                value={formData.startDate}
                                onChange={handleChange}
                            />

                            {validationErrors.startDate && (
                                <small className="field-error">
                                    {validationErrors.startDate}
                                </small>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="endDate">
                                End Date <span>*</span>
                            </label>

                            <input
                                id="endDate"
                                name="endDate"
                                type="date"
                                min={formData.startDate || undefined}
                                value={formData.endDate}
                                onChange={handleChange}
                            />

                            {validationErrors.endDate && (
                                <small className="field-error">
                                    {validationErrors.endDate}
                                </small>
                            )}
                        </div>
                    </div>
                </div>

                <div className="form-actions">
                    <button
                        type="button"
                        className="cancel-lease-btn"
                        onClick={handleCancel}
                        disabled={submitting}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="save-lease-btn"
                        disabled={submitting || loadingUnits}
                    >
                        {submitting ? "Creating Lease..." : "Create Lease"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CreateLease;
