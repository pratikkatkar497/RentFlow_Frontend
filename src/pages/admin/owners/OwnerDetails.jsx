import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getOwnerById,
    updateOwnerStatus,
} from "../../../services/adminOwnerService";

import "./OwnerDetails.css";

const OwnerDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [owner, setOwner] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [updating, setUpdating] = useState(false);

    const loadOwner = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getOwnerById(id);

            if (response?.success === false) {
                throw new Error(
                    response.message ||
                    "Failed to load owner"
                );
            }

            setOwner(response?.data || null);

            if (!response?.data) {
                setError("Owner not found.");
            }
        } catch (err) {
            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You do not have permission to view this owner."
                );
            } else if (err.response?.status === 404) {
                setError("Owner not found.");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Failed to load owner."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOwner();
    }, [id]);

    const handleStatusChange = async () => {
        if (!owner) {
            return;
        }

        try {
            setUpdating(true);

            const newStatus = !owner.enabled;

            const response =
                await updateOwnerStatus(
                    owner.id,
                    newStatus
                );

            if (response?.success === false) {
                throw new Error(
                    response.message ||
                    "Failed to update owner status"
                );
            }

            setOwner((currentOwner) => ({
                ...currentOwner,
                enabled: newStatus,
            }));

            setShowModal(false);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to update owner status."
            );
        } finally {
            setUpdating(false);
        }
    };

    const formatDate = (date) => {
        if (!date) {
            return "—";
        }

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "—";
        }

        return parsedDate.toLocaleString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            }
        );
    };

    const getInitials = () => {
        if (!owner) {
            return "O";
        }

        const first =
            owner.firstName?.charAt(0) || "";

        const last =
            owner.lastName?.charAt(0) || "";

        return `${first}${last}`
            .toUpperCase()
            .trim() || "O";
    };

    if (loading) {
        return (
            <div className="owner-details-page">

                <div className="owner-details-loading-header">
                    <div className="details-skeleton-avatar"></div>

                    <div>
                        <div className="details-skeleton-title"></div>
                        <div className="details-skeleton-text"></div>
                    </div>
                </div>

                <div className="details-skeleton-grid">
                    {[1, 2, 3, 4].map((item) => (
                        <div
                            className="details-skeleton-card"
                            key={item}
                        >
                            <div className="details-skeleton-line"></div>
                            <div className="details-skeleton-line large"></div>
                            <div className="details-skeleton-line"></div>
                        </div>
                    ))}
                </div>

            </div>
        );
    }

    if (error && !owner) {
        return (
            <div className="owner-details-page">

                <div className="owner-details-error">

                    <div className="error-icon">
                        !
                    </div>

                    <h2>
                        Unable to load owner
                    </h2>

                    <p>
                        {error}
                    </p>

                    <div className="error-actions">

                        <button
                            className="secondary-button"
                            onClick={() =>
                                navigate(
                                    "/admin/owners"
                                )
                            }
                        >
                            Back to Owners
                        </button>

                        <button
                            className="primary-button"
                            onClick={loadOwner}
                        >
                            Retry
                        </button>

                    </div>

                </div>

            </div>
        );
    }

    if (!owner) {
        return null;
    }

    return (
        <div className="owner-details-page">

            {/* Header */}

            <div className="owner-details-header">

                <button
                    className="back-button"
                    onClick={() =>
                        navigate("/admin/owners")
                    }
                >
                    ← Back to Owners
                </button>

                <div className="owner-header-content">

                    <div className="large-owner-avatar">
                        {getInitials()}
                    </div>

                    <div className="owner-header-info">

                        <div className="owner-title-row">

                            <h1>
                                {owner.firstName}{" "}
                                {owner.lastName}
                            </h1>

                            <span
                                className={
                                    owner.enabled
                                        ? "status-badge active"
                                        : "status-badge inactive"
                                }
                            >
                                {owner.enabled
                                    ? "Active"
                                    : "Inactive"}
                            </span>

                        </div>

                        <p>
                            {owner.email}
                        </p>

                        <span className="owner-role">
                            OWNER
                        </span>

                    </div>

                </div>

                <div className="owner-header-actions">

<button
    className="edit-owner-button"
    type="button"
    onClick={() =>
        navigate(`/admin/owners/${id}/edit`)
    }
>
    Edit Owner
</button>
                    <button
                        className={
                            owner.enabled
                                ? "disable-owner-button"
                                : "enable-owner-button"
                        }
                        onClick={() =>
                            setShowModal(true)
                        }
                    >
                        {owner.enabled
                            ? "Disable Owner"
                            : "Enable Owner"}
                    </button>

                </div>

            </div>

            {/* Error */}

            {error && (
                <div className="owner-details-error-banner">
                    {error}
                </div>
            )}

            {/* Information */}

            <div className="owner-details-grid">

                {/* Personal Information */}

                <div className="owner-detail-card">

                    <div className="card-heading">
                        <h2>
                            Personal Information
                        </h2>

                        <span>
                            👤
                        </span>
                    </div>

                    <div className="detail-list">

                        <div className="detail-item">
                            <span>
                                First Name
                            </span>

                            <strong>
                                {owner.firstName || "—"}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>
                                Last Name
                            </span>

                            <strong>
                                {owner.lastName || "—"}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>
                                Email
                            </span>

                            <strong>
                                {owner.email || "—"}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>
                                Phone
                            </span>

                            <strong>
                                {owner.phone || "—"}
                            </strong>
                        </div>

                    </div>

                </div>

                {/* Organization */}

                <div className="owner-detail-card">

                    <div className="card-heading">
                        <h2>
                            Organization
                        </h2>

                        <span>
                            🏢
                        </span>
                    </div>

                    <div className="detail-list">

                        <div className="detail-item">
                            <span>
                                Organization Name
                            </span>

                            <strong>
                                {
                                    owner.organizationName ||
                                    "—"
                                }
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>
                                Organization ID
                            </span>

                            <strong>
                                {
                                    owner.organizationId ||
                                    "—"
                                }
                            </strong>
                        </div>

                    </div>

                </div>

                {/* Account */}

                <div className="owner-detail-card">

                    <div className="card-heading">
                        <h2>
                            Account
                        </h2>

                        <span>
                            🔐
                        </span>
                    </div>

                    <div className="detail-list">

                        <div className="detail-item">
                            <span>
                                User ID
                            </span>

                            <strong>
                                {owner.id}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>
                                Role
                            </span>

                            <strong>
                                OWNER
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>
                                Status
                            </span>

                            <strong
                                className={
                                    owner.enabled
                                        ? "text-active"
                                        : "text-inactive"
                                }
                            >
                                {owner.enabled
                                    ? "Active"
                                    : "Inactive"}
                            </strong>
                        </div>

                    </div>

                </div>

                {/* Activity */}

                <div className="owner-detail-card">

                    <div className="card-heading">
                        <h2>
                            Activity
                        </h2>

                        <span>
                            📅
                        </span>
                    </div>

                    <div className="detail-list">

                        <div className="detail-item">
                            <span>
                                Created
                            </span>

                            <strong>
                                {formatDate(
                                    owner.createdAt
                                )}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>
                                Last Updated
                            </span>

                            <strong>
                                {formatDate(
                                    owner.updatedAt
                                )}
                            </strong>
                        </div>

                    </div>

                </div>

            </div>

            {/* Organization Summary */}

            <div className="owner-summary-panel">

                <div>
                    <span>
                        Organization
                    </span>

                    <strong>
                        {
                            owner.organizationName ||
                            "Not assigned"
                        }
                    </strong>
                </div>

                <div>
                    <span>
                        Account Status
                    </span>

                    <strong>
                        {owner.enabled
                            ? "Active"
                            : "Inactive"}
                    </strong>
                </div>

                <div>
                    <span>
                        Owner ID
                    </span>

                    <strong>
                        #{owner.id}
                    </strong>
                </div>

            </div>

            {/* Confirmation Modal */}

            {showModal && (
                <div className="owner-details-modal-overlay">

                    <div className="owner-details-modal">

                        <div className="modal-icon">
                            {owner.enabled
                                ? "⚠️"
                                : "✓"}
                        </div>

                        <h2>
                            {owner.enabled
                                ? "Disable Owner?"
                                : "Enable Owner?"}
                        </h2>

                        <p>
                            Are you sure you want to{" "}
                            {owner.enabled
                                ? "disable"
                                : "enable"}{" "}
                            <strong>
                                {owner.firstName}{" "}
                                {owner.lastName}
                            </strong>
                            ?
                        </p>

                        {owner.enabled && (
                            <div className="modal-warning">
                                This owner will no longer
                                be able to log in while
                                the account is disabled.
                            </div>
                        )}

                        <div className="modal-actions">

                            <button
                                className="cancel-button"
                                onClick={() =>
                                    setShowModal(false)
                                }
                                disabled={updating}
                            >
                                Cancel
                            </button>

                            <button
                                className={
                                    owner.enabled
                                        ? "confirm-disable-button"
                                        : "confirm-enable-button"
                                }
                                onClick={
                                    handleStatusChange
                                }
                                disabled={updating}
                            >
                                {updating
                                    ? "Updating..."
                                    : owner.enabled
                                    ? "Disable Owner"
                                    : "Enable Owner"}
                            </button>

                        </div>

                    </div>

                </div>
            )}

        </div>
    );
};

export default OwnerDetails;