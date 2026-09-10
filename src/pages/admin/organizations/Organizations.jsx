
import { useEffect, useMemo, useState } from "react";
import {
    Building2,
    CheckCircle,
    Eye,
    Pencil,
    Plus,
    RefreshCw,
    Search,
    ShieldCheck,
    UserRound,
    XCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
    activateOrganization,
    deactivateOrganization,
    getOrganizations,
} from "../../../services/adminOrganizationService";

import "./Organizations.css";

const Organizations = () => {
    const navigate = useNavigate();

    // =========================
    // State
    // =========================

    const [organizations, setOrganizations] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [search, setSearch] = useState("");

    const [error, setError] = useState("");
    const [errorType, setErrorType] = useState("");

    // Activate / Deactivate modal
    const [selectedOrganization, setSelectedOrganization] =
        useState(null);

    const [showStatusModal, setShowStatusModal] =
        useState(false);

    const [updatingStatus, setUpdatingStatus] =
        useState(false);

    // =========================
    // Fetch Organizations
    // =========================

    const fetchOrganizations = async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");
            setErrorType("");

            const response = await getOrganizations();

            if (!response || response.success === false) {
                throw new Error(
                    response?.message ||
                        "Failed to fetch organizations."
                );
            }

            const data = Array.isArray(response.data)
                ? response.data
                : [];

            setOrganizations(data);
        } catch (err) {
            console.error(
                "Error fetching organizations:",
                err
            );

            const status = err?.response?.status;

            if (status === 401) {
                setError(
                    "Your session has expired. Please log in again."
                );

                setErrorType("AUTH");
            } else if (status === 403) {
                setError(
                    "You do not have permission to view organizations."
                );

                setErrorType("FORBIDDEN");
            } else {
                setError(
                    err?.response?.data?.message ||
                        err?.message ||
                        "Unable to load organizations."
                );

                setErrorType("GENERAL");
            }

            setOrganizations([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    // =========================
    // Initial Load
    // =========================

    useEffect(() => {
        fetchOrganizations();
    }, []);

    // =========================
    // Search
    // =========================

    const filteredOrganizations = useMemo(() => {
        const value = search.trim().toLowerCase();

        if (!value) {
            return organizations;
        }

        return organizations.filter((organization) => {
            const organizationName =
                organization.name?.toLowerCase() || "";

            const slug =
                organization.slug?.toLowerCase() || "";

            const description =
                organization.description?.toLowerCase() || "";

            const ownerName =
                organization.ownerName?.toLowerCase() || "";

            const ownerEmail =
                organization.ownerEmail?.toLowerCase() || "";

            return (
                organizationName.includes(value) ||
                slug.includes(value) ||
                description.includes(value) ||
                ownerName.includes(value) ||
                ownerEmail.includes(value)
            );
        });
    }, [organizations, search]);

    // =========================
    // Summary
    // =========================

    const totalOrganizations = organizations.length;

    const activeOrganizations = organizations.filter(
        (organization) =>
            organization.active === true
    ).length;

    const inactiveOrganizations = organizations.filter(
        (organization) =>
            organization.active === false
    ).length;

    // =========================
    // Open Status Modal
    // =========================

    const handleStatusClick = (organization) => {
        setSelectedOrganization(organization);
        setShowStatusModal(true);
    };

    // =========================
    // Activate / Deactivate
    // =========================

    const handleStatusChange = async () => {
        if (!selectedOrganization) {
            return;
        }

        try {
            setUpdatingStatus(true);
            setError("");

            const isActivating =
                selectedOrganization.active === false;

            let response;

            if (isActivating) {
                response = await activateOrganization(
                    selectedOrganization.id
                );
            } else {
                response = await deactivateOrganization(
                    selectedOrganization.id
                );
            }

            if (response?.success === false) {
                throw new Error(
                    response?.message ||
                        "Failed to update organization status."
                );
            }

            // Update organization without removing it
            setOrganizations((currentOrganizations) =>
                currentOrganizations.map((organization) =>
                    organization.id ===
                    selectedOrganization.id
                        ? {
                              ...organization,
                              active: isActivating,
                          }
                        : organization
                )
            );

            // Close modal
            setShowStatusModal(false);
            setSelectedOrganization(null);
        } catch (err) {
            console.error(
                "Error updating organization status:",
                err
            );

            const status = err?.response?.status;

            if (status === 401) {
                setError(
                    "Your session has expired. Please log in again."
                );
            } else if (status === 403) {
                setError(
                    "You do not have permission to update organizations."
                );
            } else {
                setError(
                    err?.response?.data?.message ||
                        err?.message ||
                        "Unable to update organization status."
                );
            }
        } finally {
            setUpdatingStatus(false);
        }
    };

    // =========================
    // Helpers
    // =========================

    const getInitial = (name) => {
        if (!name) {
            return "O";
        }

        return name.charAt(0).toUpperCase();
    };

    const getOwnerInitial = (name) => {
        if (!name) {
            return "O";
        }

        return name.charAt(0).toUpperCase();
    };

    const formatDate = (value) => {
        if (!value) {
            return "—";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const handleRetry = () => {
        fetchOrganizations();
    };

    // =========================
    // JSX
    // =========================

    return (
        <div className="organizations-page">

            {/* =========================================
                Header
            ========================================= */}

            <div className="organizations-header">

                <div>
                    <div className="organizations-title-row">

                        <div className="organizations-title-icon">
                            <Building2 size={22} />
                        </div>

                        <div>
                            <h1>
                                Organizations
                            </h1>

                            <p>
                                Manage organizations across the
                                RentFlow platform.
                            </p>
                        </div>

                    </div>
                </div>

                <div className="organizations-header-actions">

                    {/* Refresh */}

                    <button
                        type="button"
                        className="organizations-refresh-btn"
                        onClick={() =>
                            fetchOrganizations(true)
                        }
                        disabled={
                            loading || refreshing
                        }
                    >
                        <RefreshCw
                            size={16}
                            className={
                                refreshing
                                    ? "organizations-spin"
                                    : ""
                            }
                        />

                        <span>
                            Refresh
                        </span>
                    </button>

                    {/* Create */}

                    <button
                        type="button"
                        className="organizations-create-btn"
                        onClick={() =>
                            navigate(
                                "/admin/organizations/new"
                            )
                        }
                    >
                        <Plus size={17} />

                        <span>
                            Create Organization
                        </span>
                    </button>

                </div>

            </div>

            {/* =========================================
                Error
            ========================================= */}

            {error && (
                <div className="organizations-error">

                    <div className="organizations-error-content">

                        <XCircle size={19} />

                        <span>
                            {error}
                        </span>

                    </div>

                    <button
                        type="button"
                        onClick={handleRetry}
                    >
                        Retry
                    </button>

                </div>
            )}

            {/* =========================================
                Summary Cards
            ========================================= */}

            {!loading && !error && (
                <div className="organizations-summary">

                    {/* Total */}

                    <div className="organizations-summary-card">

                        <div className="organizations-summary-icon">
                            <Building2 size={19} />
                        </div>

                        <div>
                            <span>
                                Total Organizations
                            </span>

                            <strong>
                                {totalOrganizations}
                            </strong>
                        </div>

                    </div>

                    {/* Active */}

                    <div className="organizations-summary-card">

                        <div className="organizations-summary-icon success">
                            <ShieldCheck size={19} />
                        </div>

                        <div>
                            <span>
                                Active Organizations
                            </span>

                            <strong>
                                {activeOrganizations}
                            </strong>
                        </div>

                    </div>

                    {/* Inactive */}

                    <div className="organizations-summary-card">

                        <div className="organizations-summary-icon">
                            <XCircle size={19} />
                        </div>

                        <div>
                            <span>
                                Inactive Organizations
                            </span>

                            <strong>
                                {inactiveOrganizations}
                            </strong>
                        </div>

                    </div>

                </div>
            )}

            {/* =========================================
                Search Toolbar
            ========================================= */}

            {!loading &&
                !error &&
                organizations.length > 0 && (
                    <div className="organizations-toolbar">

                        <div className="organizations-search">

                            <Search size={17} />

                            <input
                                type="text"
                                value={search}
                                onChange={(event) =>
                                    setSearch(
                                        event.target.value
                                    )
                                }
                                placeholder="Search organization, owner, email..."
                            />

                            {search && (
                                <button
                                    type="button"
                                    className="organizations-search-clear"
                                    onClick={() =>
                                        setSearch("")
                                    }
                                    aria-label="Clear search"
                                >
                                    ×
                                </button>
                            )}

                        </div>

                        <span className="organizations-result-count">

                            {filteredOrganizations.length}{" "}

                            {filteredOrganizations.length === 1
                                ? "organization"
                                : "organizations"}

                        </span>

                    </div>
                )}

            {/* =========================================
                Loading
            ========================================= */}

            {loading && (
                <div className="organizations-table-container">

                    <div className="organizations-table">

                        <div className="organizations-table-head">

                            <span>
                                Organization
                            </span>

                            <span>
                                Owner
                            </span>

                            <span>
                                Slug
                            </span>

                            <span>
                                Description
                            </span>

                            <span>
                                Created
                            </span>

                            <span>
                                Status
                            </span>

                            <span>
                                Actions
                            </span>

                        </div>

                        {Array.from({
                            length: 6,
                        }).map((_, index) => (
                            <div
                                className="organizations-skeleton-row"
                                key={index}
                            >

                                <div className="organizations-skeleton organization" />

                                <div className="organizations-skeleton organization" />

                                <div className="organizations-skeleton" />

                                <div className="organizations-skeleton wide" />

                                <div className="organizations-skeleton" />

                                <div className="organizations-skeleton small" />

                                <div className="organizations-skeleton actions" />

                            </div>
                        ))}

                    </div>

                </div>
            )}

            {/* =========================================
                Empty State
            ========================================= */}

            {!loading &&
                !error &&
                organizations.length === 0 && (
                    <div className="organizations-empty">

                        <div className="organizations-empty-icon">
                            <Building2 size={30} />
                        </div>

                        <h2>
                            No organizations found
                        </h2>

                        <p>
                            There are currently no organizations
                            on the platform.
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    "/admin/organizations/new"
                                )
                            }
                        >
                            <Plus size={17} />

                            Create Organization
                        </button>

                    </div>
                )}

            {/* =========================================
                Search Empty
            ========================================= */}

            {!loading &&
                !error &&
                organizations.length > 0 &&
                filteredOrganizations.length === 0 && (
                    <div className="organizations-empty search-empty">

                        <div className="organizations-empty-icon">
                            <Search size={28} />
                        </div>

                        <h2>
                            No matching organizations
                        </h2>

                        <p>
                            Try a different organization name,
                            slug, description, owner name, or email.
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                setSearch("")
                            }
                        >
                            Clear Search
                        </button>

                    </div>
                )}

            {/* =========================================
                Desktop Table
            ========================================= */}

            {!loading &&
                !error &&
                filteredOrganizations.length > 0 && (
                    <div className="organizations-table-container">

                        <div className="organizations-table">

                            {/* Table Header */}

                            <div className="organizations-table-head">

                                <span>
                                    Organization
                                </span>

                                <span>
                                    Owner
                                </span>

                                <span>
                                    Slug
                                </span>

                                <span>
                                    Description
                                </span>

                                <span>
                                    Created
                                </span>

                                <span>
                                    Status
                                </span>

                                <span>
                                    Actions
                                </span>

                            </div>

                            {/* Table Rows */}

                            {filteredOrganizations.map(
                                (organization) => (
                                    <div
                                        className="organizations-table-row"
                                        key={organization.id}
                                    >

                                        {/* Organization */}

                                        <div className="organization-name-cell">

                                            <div className="organization-avatar">
                                                {getInitial(
                                                    organization.name
                                                )}
                                            </div>

                                            <div>

                                                <strong>
                                                    {
                                                        organization.name
                                                    }
                                                </strong>

                                                <span>
                                                    ID:{" "}
                                                    {
                                                        organization.id
                                                    }
                                                </span>

                                            </div>

                                        </div>

                                        {/* Owner */}

                                        <div className="organization-owner-cell">

                                            {organization.ownerId ? (
                                                <>
                                                    <div className="organization-owner-avatar">
                                                        {getOwnerInitial(
                                                            organization.ownerName
                                                        )}
                                                    </div>

                                                    <div className="organization-owner-info">

                                                        <strong>
                                                            {
                                                                organization.ownerName
                                                            }
                                                        </strong>

                                                        <span>
                                                            {
                                                                organization.ownerEmail
                                                            }
                                                        </span>

                                                    </div>
                                                </>
                                            ) : (
                                                <div className="organization-no-owner">

                                                    <UserRound
                                                        size={16}
                                                    />

                                                    <span>
                                                        No Owner Assigned
                                                    </span>

                                                </div>
                                            )}

                                        </div>

                                        {/* Slug */}

                                        <div className="organization-slug">
                                            {organization.slug ||
                                                "—"}
                                        </div>

                                        {/* Description */}

                                        <div className="organization-description">
                                            {organization.description ||
                                                "No description"}
                                        </div>

                                        {/* Created */}

                                        <div className="organization-created">
                                            {formatDate(
                                                organization.createdAt
                                            )}
                                        </div>

                                        {/* Status */}

                                        <div>

                                            {organization.active ? (
                                                <span className="organization-status active">

                                                    <CheckCircle
                                                        size={14}
                                                    />

                                                    Active

                                                </span>
                                            ) : (
                                                <span className="organization-status inactive">

                                                    <XCircle
                                                        size={14}
                                                    />

                                                    Inactive

                                                </span>
                                            )}

                                        </div>

                                        {/* Actions */}

                                        <div className="organization-actions">

                                            {/* View */}

                                            <button
                                                type="button"
                                                title="View organization"
                                                onClick={() =>
                                                    navigate(
                                                        `/admin/organizations/${organization.id}`
                                                    )
                                                }
                                            >
                                                <Eye size={16} />
                                            </button>

                                            {/* Edit */}

                                            <button
                                                type="button"
                                                title="Edit organization"
                                                onClick={() =>
                                                    navigate(
                                                        `/admin/organizations/${organization.id}/edit`
                                                    )
                                                }
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            {/* Activate / Deactivate */}

                                            <button
                                                type="button"
                                                className={
                                                    organization.active
                                                        ? "deactivate-button"
                                                        : "activate-button"
                                                }
                                                onClick={() =>
                                                    handleStatusClick(
                                                        organization
                                                    )
                                                }
                                            >

                                                {organization.active
                                                    ? "Deactivate"
                                                    : "Activate"}

                                            </button>

                                        </div>

                                    </div>
                                )
                            )}

                        </div>

                    </div>
                )}

            {/* =========================================
                Mobile Cards
            ========================================= */}

            {!loading &&
                !error &&
                filteredOrganizations.length > 0 && (
                    <div className="organizations-mobile-list">

                        {filteredOrganizations.map(
                            (organization) => (
                                <div
                                    className="organization-mobile-card"
                                    key={organization.id}
                                >

                                    {/* Top */}

                                    <div className="organization-mobile-top">

                                        <div className="organization-name-cell">

                                            <div className="organization-avatar">
                                                {getInitial(
                                                    organization.name
                                                )}
                                            </div>

                                            <div>

                                                <strong>
                                                    {
                                                        organization.name
                                                    }
                                                </strong>

                                                <span>
                                                    ID:{" "}
                                                    {
                                                        organization.id
                                                    }
                                                </span>

                                            </div>

                                        </div>

                                        {/* Status */}

                                        {organization.active ? (
                                            <span className="organization-status active">

                                                <CheckCircle
                                                    size={14}
                                                />

                                                Active

                                            </span>
                                        ) : (
                                            <span className="organization-status inactive">

                                                <XCircle
                                                    size={14}
                                                />

                                                Inactive

                                            </span>
                                        )}

                                    </div>

                                    {/* Details */}

                                    <div className="organization-mobile-details">

                                        <div>

                                            <span>
                                                Owner
                                            </span>

                                            {organization.ownerId ? (
                                                <div className="organization-mobile-owner">

                                                    <div className="organization-owner-avatar">
                                                        {getOwnerInitial(
                                                            organization.ownerName
                                                        )}
                                                    </div>

                                                    <div className="organization-mobile-owner-info">

                                                        <strong>
                                                            {
                                                                organization.ownerName
                                                            }
                                                        </strong>

                                                        <span>
                                                            {
                                                                organization.ownerEmail
                                                            }
                                                        </span>

                                                    </div>

                                                </div>
                                            ) : (
                                                <strong className="organization-mobile-no-owner">
                                                    No Owner Assigned
                                                </strong>
                                            )}

                                        </div>

                                        <div>

                                            <span>
                                                Slug
                                            </span>

                                            <strong>
                                                {organization.slug ||
                                                    "—"}
                                            </strong>

                                        </div>

                                        <div>

                                            <span>
                                                Created
                                            </span>

                                            <strong>
                                                {formatDate(
                                                    organization.createdAt
                                                )}
                                            </strong>

                                        </div>

                                        <div className="full">

                                            <span>
                                                Description
                                            </span>

                                            <strong>
                                                {organization.description ||
                                                    "No description"}
                                            </strong>

                                        </div>

                                    </div>

                                    {/* Mobile Actions */}

                                    <div className="organization-mobile-actions">

                                        {/* View */}

                                        <button
                                            type="button"
                                            onClick={() =>
                                                navigate(
                                                    `/admin/organizations/${organization.id}`
                                                )
                                            }
                                        >
                                            <Eye size={16} />

                                            View
                                        </button>

                                        {/* Edit */}

                                        <button
                                            type="button"
                                            onClick={() =>
                                                navigate(
                                                    `/admin/organizations/${organization.id}/edit`
                                                )
                                            }
                                        >
                                            <Pencil size={16} />

                                            Edit
                                        </button>

                                        {/* Activate / Deactivate */}

                                        <button
                                            type="button"
                                            className={
                                                organization.active
                                                    ? "danger"
                                                    : "activate-button"
                                            }
                                            onClick={() =>
                                                handleStatusClick(
                                                    organization
                                                )
                                            }
                                        >

                                            {organization.active ? (
                                                <>
                                                    <XCircle size={16} />

                                                    Deactivate
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircle size={16} />

                                                    Activate
                                                </>
                                            )}

                                        </button>

                                    </div>

                                </div>
                            )
                        )}

                    </div>
                )}

            {/* =========================================
                Activate / Deactivate Modal
            ========================================= */}

            {showStatusModal &&
                selectedOrganization && (
                    <div
                        className="organization-modal-overlay"
                        onMouseDown={(event) => {
                            if (
                                event.target ===
                                event.currentTarget
                            ) {
                                if (!updatingStatus) {
                                    setShowStatusModal(false);
                                    setSelectedOrganization(null);
                                }
                            }
                        }}
                    >

                        <div className="organization-modal">

                            {/* Icon */}

                            <div className="organization-modal-icon">

                                {selectedOrganization.active ? (
                                    <XCircle size={25} />
                                ) : (
                                    <CheckCircle size={25} />
                                )}

                            </div>

                            {/* Title */}

                            <h2>

                                {selectedOrganization.active
                                    ? "Deactivate Organization?"
                                    : "Activate Organization?"}

                            </h2>

                            {/* Message */}

                            <p>

                                Are you sure you want to{" "}

                                {selectedOrganization.active
                                    ? "deactivate"
                                    : "activate"}{" "}

                                <strong>
                                    {
                                        selectedOrganization.name
                                    }
                                </strong>
                                ?

                            </p>

                            {/* Warning */}

                            {selectedOrganization.active && (
                                <p className="organization-modal-warning">

                                    This organization will become
                                    inactive. You can activate it
                                    again later.

                                </p>
                            )}

                            {/* Activate Message */}

                            {!selectedOrganization.active && (
                                <p className="organization-modal-success">

                                    This organization will become
                                    active again and can be used
                                    on the platform.

                                </p>
                            )}

                            {/* Modal Actions */}

                            <div className="organization-modal-actions">

                                {/* Cancel */}

                                <button
                                    type="button"
                                    className="organization-cancel-button"
                                    onClick={() => {
                                        setShowStatusModal(false);
                                        setSelectedOrganization(null);
                                    }}
                                    disabled={
                                        updatingStatus
                                    }
                                >
                                    Cancel
                                </button>

                                {/* Confirm */}

                                <button
                                    type="button"
                                    className={
                                        selectedOrganization.active
                                            ? "organization-confirm-deactivate"
                                            : "organization-confirm-activate"
                                    }
                                    onClick={
                                        handleStatusChange
                                    }
                                    disabled={
                                        updatingStatus
                                    }
                                >

                                    {updatingStatus ? (
                                        <>
                                            <RefreshCw
                                                size={15}
                                                className="organizations-spin"
                                            />

                                            Updating...
                                        </>
                                    ) : selectedOrganization.active ? (
                                        <>
                                            <XCircle size={15} />

                                            Deactivate
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle size={15} />

                                            Activate
                                        </>
                                    )}

                                </button>

                            </div>

                        </div>

                    </div>
                )}

        </div>
    );
};

export default Organizations;

