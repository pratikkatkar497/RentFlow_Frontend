import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    getOwners,
    updateOwnerStatus,
} from "../../../services/adminOwnerService";

import "./Owners.css";

const Owners = () => {
    const navigate = useNavigate();

    const [owners, setOwners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [selectedOwner, setSelectedOwner] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [updating, setUpdating] = useState(false);

    const loadOwners = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getOwners();

            if (response?.success === false) {
                throw new Error(
                    response.message || "Failed to load owners"
                );
            }

            setOwners(response?.data || []);
        } catch (err) {
            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You do not have permission to view owners."
                );
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Failed to load owners."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOwners();
    }, []);

    const filteredOwners = useMemo(() => {
        const searchText = search
            .trim()
            .toLowerCase();

        return owners.filter((owner) => {
            const fullName =
                `${owner.firstName || ""} ${owner.lastName || ""}`
                    .toLowerCase();

            const email =
                (owner.email || "").toLowerCase();

            const phone =
                (owner.phone || "").toLowerCase();

            const organization =
                (owner.organizationName || "").toLowerCase();

            const matchesSearch =
                !searchText ||
                fullName.includes(searchText) ||
                email.includes(searchText) ||
                phone.includes(searchText) ||
                organization.includes(searchText);

            const matchesStatus =
                statusFilter === "ALL" ||
                (statusFilter === "ACTIVE" &&
                    owner.enabled === true) ||
                (statusFilter === "INACTIVE" &&
                    owner.enabled === false);

            return matchesSearch && matchesStatus;
        });
    }, [owners, search, statusFilter]);

    const totalOwners = owners.length;

    const activeOwners = owners.filter(
        (owner) => owner.enabled === true
    ).length;

    const inactiveOwners = owners.filter(
        (owner) => owner.enabled === false
    ).length;

    const handleStatusClick = (owner) => {
        setSelectedOwner(owner);
        setShowModal(true);
    };

    const handleStatusChange = async () => {
        if (!selectedOwner) {
            return;
        }

        try {
            setUpdating(true);

            const newStatus =
                !selectedOwner.enabled;

            const response =
                await updateOwnerStatus(
                    selectedOwner.id,
                    newStatus
                );

            if (response?.success === false) {
                throw new Error(
                    response.message ||
                    "Failed to update owner status"
                );
            }

            setOwners((currentOwners) =>
                currentOwners.map((owner) =>
                    owner.id === selectedOwner.id
                        ? {
                              ...owner,
                              enabled: newStatus,
                          }
                        : owner
                )
            );

            setShowModal(false);
            setSelectedOwner(null);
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

        return parsedDate.toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
            }
        );
    };

    if (loading) {
        return (
            <div className="owners-page">
                <div className="owners-header">
                    <div>
                        <div className="skeleton-title"></div>
                        <div className="skeleton-subtitle"></div>
                    </div>
                </div>

                <div className="owners-summary">
                    {[1, 2, 3].map((item) => (
                        <div
                            className="owner-summary-card skeleton-card"
                            key={item}
                        >
                            <div className="skeleton-small"></div>
                            <div className="skeleton-number"></div>
                        </div>
                    ))}
                </div>

                <div className="owners-table-card">
                    <div className="skeleton-table"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="owners-page">

            {/* Header */}
            <div className="owners-header">
                <div>
                    <h1>Owners</h1>
                    <p>
                        Manage property owners across
                        your organizations.
                    </p>
                </div>

                <button
                    className="primary-button"
                    onClick={() =>
                        navigate("/admin/owners/new")
                    }
                >
                    + Create Owner
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="owners-error">
                    <span>{error}</span>

                    <button
                        onClick={loadOwners}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Summary */}
            <div className="owners-summary">

                <div className="owner-summary-card">
                    <div className="summary-label">
                        Total Owners
                    </div>

                    <div className="summary-value">
                        {totalOwners}
                    </div>
                </div>

                <div className="owner-summary-card">
                    <div className="summary-label">
                        Active Owners
                    </div>

                    <div className="summary-value">
                        {activeOwners}
                    </div>
                </div>

                <div className="owner-summary-card">
                    <div className="summary-label">
                        Inactive Owners
                    </div>

                    <div className="summary-value">
                        {inactiveOwners}
                    </div>
                </div>

            </div>

            {/* Filters */}
            <div className="owners-filters">

                <div className="owner-search">
                    <input
                        type="text"
                        placeholder="Search by name, email, phone or organization..."
                        value={search}
                        onChange={(event) =>
                            setSearch(
                                event.target.value
                            )
                        }
                    />
                </div>

                <div className="owner-status-filter">
                    <select
                        value={statusFilter}
                        onChange={(event) =>
                            setStatusFilter(
                                event.target.value
                            )
                        }
                    >
                        <option value="ALL">
                            All Status
                        </option>

                        <option value="ACTIVE">
                            Active
                        </option>

                        <option value="INACTIVE">
                            Inactive
                        </option>
                    </select>
                </div>

                <button
                    className="refresh-button"
                    onClick={loadOwners}
                >
                    Refresh
                </button>

            </div>

            {/* Empty */}
            {filteredOwners.length === 0 ? (
                <div className="owners-empty">
                    <div className="empty-icon">
                        👤
                    </div>

                    <h2>
                        {owners.length === 0
                            ? "No owners found"
                            : "No matching owners"}
                    </h2>

                    <p>
                        {owners.length === 0
                            ? "Create your first owner to get started."
                            : "Try changing your search or status filter."}
                    </p>

                    {owners.length === 0 && (
                        <button
                            className="primary-button"
                            onClick={() =>
                                navigate(
                                    "/admin/owners/new"
                                )
                            }
                        >
                            + Create Owner
                        </button>
                    )}
                </div>
            ) : (
                <>
                    {/* Desktop */}
                    <div className="owners-table-wrapper">

                        <table className="owners-table">

                            <thead>
                                <tr>
                                    <th>Owner</th>
                                    <th>Contact</th>
                                    <th>Organization</th>
                                    <th>Status</th>
                                    <th>Created</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredOwners.map(
                                    (owner) => (
                                        <tr key={owner.id}>

                                            <td>
                                                <div className="owner-info">
                                                    <div className="owner-avatar">
                                                        {(
                                                            owner.firstName ||
                                                            "O"
                                                        )
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>

                                                    <div>
                                                        <div className="owner-name">
                                                            {
                                                                owner.firstName
                                                            }{" "}
                                                            {
                                                                owner.lastName
                                                            }
                                                        </div>

                                                        <div className="owner-id">
                                                            ID:{" "}
                                                            {
                                                                owner.id
                                                            }
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="contact-info">
                                                    <span>
                                                        {
                                                            owner.email
                                                        }
                                                    </span>

                                                    <span>
                                                        {
                                                            owner.phone
                                                        }
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="organization-info">
                                                    <span>
                                                        {
                                                            owner.organizationName ||
                                                            "—"
                                                        }
                                                    </span>

                                                    {owner.organizationId && (
                                                        <small>
                                                            Org ID:{" "}
                                                            {
                                                                owner.organizationId
                                                            }
                                                        </small>
                                                    )}
                                                </div>
                                            </td>

                                            <td>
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
                                            </td>

                                            <td>
                                                {formatDate(
                                                    owner.createdAt
                                                )}
                                            </td>

                                            <td>
                                                <div className="owner-actions">

                                                    <button
                                                        className="view-button"
                                                        onClick={() =>
                                                            navigate(
                                                                `/admin/owners/${owner.id}`
                                                            )
                                                        }
                                                    >
                                                        View
                                                    </button>

                                                    <button
                                                        className={
                                                            owner.enabled
                                                                ? "disable-button"
                                                                : "enable-button"
                                                        }
                                                        onClick={() =>
                                                            handleStatusClick(
                                                                owner
                                                            )
                                                        }
                                                    >
                                                        {owner.enabled
                                                            ? "Disable"
                                                            : "Enable"}
                                                    </button>

                                                </div>
                                            </td>

                                        </tr>
                                    )
                                )}
                            </tbody>

                        </table>

                    </div>

                    {/* Mobile */}
                    <div className="owners-mobile-list">

                        {filteredOwners.map(
                            (owner) => (
                                <div
                                    className="owner-mobile-card"
                                    key={owner.id}
                                >

                                    <div className="mobile-owner-header">

                                        <div className="owner-info">

                                            <div className="owner-avatar">
                                                {(
                                                    owner.firstName ||
                                                    "O"
                                                )
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>

                                            <div>
                                                <div className="owner-name">
                                                    {
                                                        owner.firstName
                                                    }{" "}
                                                    {
                                                        owner.lastName
                                                    }
                                                </div>

                                                <div className="owner-email">
                                                    {
                                                        owner.email
                                                    }
                                                </div>
                                            </div>

                                        </div>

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

                                    <div className="mobile-owner-details">

                                        <div>
                                            <span>
                                                Phone
                                            </span>

                                            <strong>
                                                {
                                                    owner.phone
                                                }
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                Organization
                                            </span>

                                            <strong>
                                                {
                                                    owner.organizationName ||
                                                    "—"
                                                }
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                Created
                                            </span>

                                            <strong>
                                                {formatDate(
                                                    owner.createdAt
                                                )}
                                            </strong>
                                        </div>

                                    </div>

                                    <div className="mobile-owner-actions">

                                        <button
                                            className="view-button"
                                            onClick={() =>
                                                navigate(
                                                    `/admin/owners/${owner.id}`
                                                )
                                            }
                                        >
                                            View Details
                                        </button>

                                        <button
                                            className={
                                                owner.enabled
                                                    ? "disable-button"
                                                    : "enable-button"
                                            }
                                            onClick={() =>
                                                handleStatusClick(
                                                    owner
                                                )
                                            }
                                        >
                                            {owner.enabled
                                                ? "Disable"
                                                : "Enable"}
                                        </button>

                                    </div>

                                </div>
                            )
                        )}

                    </div>
                </>
            )}

            {/* Confirmation Modal */}
            {showModal &&
                selectedOwner && (
                    <div className="owner-modal-overlay">

                        <div className="owner-modal">

                            <div className="modal-icon">
                                {selectedOwner.enabled
                                    ? "⚠️"
                                    : "✓"}
                            </div>

                            <h2>
                                {selectedOwner.enabled
                                    ? "Disable Owner?"
                                    : "Enable Owner?"}
                            </h2>

                            <p>
                                Are you sure you want to{" "}
                                {selectedOwner.enabled
                                    ? "disable"
                                    : "enable"}{" "}
                                <strong>
                                    {
                                        selectedOwner.firstName
                                    }{" "}
                                    {
                                        selectedOwner.lastName
                                    }
                                </strong>
                                ?
                            </p>

                            {selectedOwner.enabled && (
                                <p className="modal-warning">
                                    The owner will no longer
                                    be able to log in while
                                    disabled.
                                </p>
                            )}

                            <div className="modal-actions">

                                <button
                                    className="cancel-button"
                                    onClick={() => {
                                        setShowModal(false);
                                        setSelectedOwner(
                                            null
                                        );
                                    }}
                                    disabled={updating}
                                >
                                    Cancel
                                </button>

                                <button
                                    className={
                                        selectedOwner.enabled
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
                                        : selectedOwner.enabled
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

export default Owners;