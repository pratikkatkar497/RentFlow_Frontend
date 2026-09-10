import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { createLease } from "../../../services/leaseService";
import { getProperties } from "../../../services/propertyService";
import { getTenants } from "../../../services/tenantService";

import "./CreateLease.css";

const CreateLease = () => {

    const navigate = useNavigate();

    const [properties, setProperties] = useState([]);
    const [tenants, setTenants] = useState([]);

    const [formData, setFormData] = useState({
        propertyId: "",
        tenantId: "",
        monthlyRent: "",
        securityDeposit: "",
        startDate: "",
        endDate: ""
    });

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [validationErrors, setValidationErrors] = useState({});

    useEffect(() => {
        loadFormData();
    }, []);

    const loadFormData = async () => {

        try {

            setLoading(true);
            setError("");

            const [propertyResponse, tenantResponse] =
                await Promise.all([
                    getProperties(),
                    getTenants()
                ]);

            console.log("Properties response:", propertyResponse);
            console.log("Tenants response:", tenantResponse);

            const propertyList =
                extractList(propertyResponse);

            const tenantList =
                extractList(tenantResponse);

                console.log("TENANT LIST:", tenantList);

            setProperties(
                propertyList.filter(
                    (property) =>
                        property.status === "AVAILABLE"
                )
            );

            setTenants(
                tenantList.filter(
                    (tenant) =>
                        tenant.status === "ACTIVE"
                )
            );

        } catch (err) {

            console.error(
                "Failed to load lease form data:",
                err
            );

            setError(
                err.response?.data?.message ||
                "Failed to load properties and tenants."
            );

        } finally {

            setLoading(false);
        }
    };

  const extractList = (response) => {
    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.data)) {
        return response.data;
    }

    if (Array.isArray(response?.data?.content)) {
        return response.data.content;
    }

    if (Array.isArray(response?.content)) {
        return response.content;
    }

    return [];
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
            errors.propertyId =
                "Please select a property.";
        }

        if (!formData.tenantId) {
            errors.tenantId =
                "Please select a tenant.";
        }

        if (!formData.monthlyRent) {
            errors.monthlyRent =
                "Monthly rent is required.";
        } else if (
            Number(formData.monthlyRent) <= 0
        ) {
            errors.monthlyRent =
                "Monthly rent must be greater than zero.";
        }

        if (!formData.securityDeposit) {
            errors.securityDeposit =
                "Security deposit is required.";
        } else if (
            Number(formData.securityDeposit) < 0
        ) {
            errors.securityDeposit =
                "Security deposit cannot be negative.";
        }

        if (!formData.startDate) {
            errors.startDate =
                "Start date is required.";
        }

        if (!formData.endDate) {
            errors.endDate =
                "End date is required.";
        }

        if (
            formData.startDate &&
            formData.endDate &&
            formData.endDate <= formData.startDate
        ) {
            errors.endDate =
                "End date must be after start date.";
        }

        setValidationErrors(errors);

        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        try {

            setSubmitting(true);
            setError("");

            const requestData = {
                propertyId: Number(formData.propertyId),
                tenantId: Number(formData.tenantId),
                monthlyRent: Number(formData.monthlyRent),
                securityDeposit: Number(formData.securityDeposit),
                startDate: formData.startDate,
                endDate: formData.endDate
            };

            await createLease(requestData);

            navigate("/leases");

        } catch (err) {

            console.error(
                "Failed to create lease:",
                err
            );

            setError(
                err.response?.data?.message ||
                "Failed to create lease."
            );

        } finally {

            setSubmitting(false);
        }
    };

    const handleCancel = () => {
        navigate("/leases");
    };


    
    const selectedProperty =
        properties.find(
            (property) =>
                String(property.id) ===
                String(formData.propertyId)
        );
console.log("SELECTED PROPERTY:", selectedProperty);

console.log(
    "TENANTS WITH PROPERTY:",
    tenants.map((tenant) => ({
        id: tenant.id,
        name: `${tenant.firstName} ${tenant.lastName}`,
        propertyId: tenant.propertyId,
        propertyName: tenant.propertyName,
        status: tenant.status
    }))
);

    const availableTenants =
        selectedProperty
            ? tenants.filter(
                (tenant) =>
                    String(tenant.propertyId) ===
                    String(selectedProperty.id)
            )
            : [];
            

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
                        Create a rental agreement for an available
                        property and active tenant.
                    </p>
                </div>

            </div>

            {error && (
                <div className="create-lease-error">
                    {error}
                </div>
            )}

            {loading ? (

                <div className="create-lease-loading">
                    Loading properties and tenants...
                </div>

            ) : (

                <form
                    className="create-lease-form"
                    onSubmit={handleSubmit}
                >

                    <div className="form-section">

                        <div className="section-heading">
                            <h2>Lease Details</h2>

                            <p>
                                Select the property and tenant for
                                this lease.
                            </p>
                        </div>

                        <div className="form-grid">

                            <div className="form-group">

                                <label htmlFor="propertyId">
                                    Property
                                    <span>*</span>
                                </label>

                                <select
                                    id="propertyId"
                                    name="propertyId"
                                    value={formData.propertyId}
                                    onChange={handleChange}
                                >
                                    <option value="">
                                        Select property
                                    </option>

                                    {properties.map(
                                        (property) => (
                                            <option
                                                key={property.id}
                                                value={property.id}
                                            >
                                                {property.propertyName}
                                                {" — "}
                                                {property.city}
                                            </option>
                                        )
                                    )}
                                </select>

                                {validationErrors.propertyId && (
                                    <small className="field-error">
                                        {
                                            validationErrors.propertyId
                                        }
                                    </small>
                                )}

                            </div>

                            <div className="form-group">

                                <label htmlFor="tenantId">
                                    Tenant
                                    <span>*</span>
                                </label>

                                <select
                                    id="tenantId"
                                    name="tenantId"
                                    value={formData.tenantId}
                                    onChange={handleChange}
                                    disabled={
                                        !formData.propertyId
                                    }
                                >
                                    <option value="">
                                        {formData.propertyId
                                            ? "Select tenant"
                                            : "Select property first"}
                                    </option>

                                    {availableTenants.map(
                                        (tenant) => (
                                            <option
                                                key={tenant.id}
                                                value={tenant.id}
                                            >
                                                {
                                                    tenant.firstName
                                                }{" "}
                                                {
                                                    tenant.lastName
                                                }
                                            </option>
                                        )
                                    )}

                                </select>

                                {formData.propertyId &&
                                    availableTenants.length === 0 && (
                                        <small className="field-warning">
                                            No active tenants are
                                            available for this property.
                                        </small>
                                    )}

                                {validationErrors.tenantId && (
                                    <small className="field-error">
                                        {
                                            validationErrors.tenantId
                                        }
                                    </small>
                                )}

                            </div>

                        </div>

                    </div>

                    <div className="form-section">

                        <div className="section-heading">
                            <h2>Financial Details</h2>

                            <p>
                                Enter the agreed rental amounts.
                            </p>
                        </div>

                        <div className="form-grid">

                            <div className="form-group">

                                <label htmlFor="monthlyRent">
                                    Monthly Rent
                                    <span>*</span>
                                </label>

                                <div className="input-with-prefix">
                                    <span>₹</span>

                                    <input
                                        id="monthlyRent"
                                        name="monthlyRent"
                                        type="number"
                                        min="1"
                                        step="0.01"
                                        placeholder="25000"
                                        value={
                                            formData.monthlyRent
                                        }
                                        onChange={handleChange}
                                    />
                                </div>

                                {validationErrors.monthlyRent && (
                                    <small className="field-error">
                                        {
                                            validationErrors.monthlyRent
                                        }
                                    </small>
                                )}

                            </div>

                            <div className="form-group">

                                <label htmlFor="securityDeposit">
                                    Security Deposit
                                    <span>*</span>
                                </label>

                                <div className="input-with-prefix">
                                    <span>₹</span>

                                    <input
                                        id="securityDeposit"
                                        name="securityDeposit"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        placeholder="50000"
                                        value={
                                            formData.securityDeposit
                                        }
                                        onChange={handleChange}
                                    />
                                </div>

                                {validationErrors.securityDeposit && (
                                    <small className="field-error">
                                        {
                                            validationErrors.securityDeposit
                                        }
                                    </small>
                                )}

                            </div>

                        </div>

                    </div>

                    <div className="form-section">

                        <div className="section-heading">
                            <h2>Lease Period</h2>

                            <p>
                                Define when the rental agreement
                                starts and ends.
                            </p>
                        </div>

                        <div className="form-grid">

                            <div className="form-group">

                                <label htmlFor="startDate">
                                    Start Date
                                    <span>*</span>
                                </label>

                                <input
                                    id="startDate"
                                    name="startDate"
                                    type="date"
                                    value={
                                        formData.startDate
                                    }
                                    onChange={handleChange}
                                />

                                {validationErrors.startDate && (
                                    <small className="field-error">
                                        {
                                            validationErrors.startDate
                                        }
                                    </small>
                                )}

                            </div>

                            <div className="form-group">

                                <label htmlFor="endDate">
                                    End Date
                                    <span>*</span>
                                </label>

                                <input
                                    id="endDate"
                                    name="endDate"
                                    type="date"
                                    value={
                                        formData.endDate
                                    }
                                    min={
                                        formData.startDate || undefined
                                    }
                                    onChange={handleChange}
                                />

                                {validationErrors.endDate && (
                                    <small className="field-error">
                                        {
                                            validationErrors.endDate
                                        }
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
                            disabled={submitting}
                        >
                            {submitting
                                ? "Creating Lease..."
                                : "Create Lease"}
                        </button>

                    </div>

                </form>
            )}

        </div>
    );
};

export default CreateLease;