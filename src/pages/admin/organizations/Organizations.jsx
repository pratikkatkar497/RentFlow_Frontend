
import { Fragment, useEffect, useMemo, useState } from "react";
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

const PAGE_SIZES = [10, 20, 50];

const getOrganizationStatus = (organization) => {
    const status = String(organization?.status || "").toUpperCase();

    if (["ACTIVE", "SUSPENDED", "CLOSED"].includes(status)) {
        return status;
    }

    // Compatibility with API responses that return only active.
    if (organization?.active === true) return "ACTIVE";
    if (organization?.active === false) return "SUSPENDED";

    return "UNKNOWN";
};

const normalizeOrganization = (organization) => {
    const status = getOrganizationStatus(organization);

    return {
        ...organization,
        status,
        active: status === "ACTIVE",
    };
};

const getErrorMessage = (error, fallback) => {
    const status = error?.response?.status;

    if (status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (status === 403) {
        return "You do not have permission to perform this action.";
    }

    return (
        error?.response?.data?.message ||
        error?.message ||
        fallback
    );
};

const Organizations = () => {
    const navigate = useNavigate();

    const [organizations, setOrganizations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");

    const [selectedOrganization, setSelectedOrganization] =
        useState(null);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // Fetch organizations. A failed refresh preserves existing data.
    const fetchOrganizations = async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await getOrganizations();

            if (!response || response.success === false) {
                throw new Error(
                    response?.message || "Failed to fetch organizations."
                );
            }

            // Supports both { success, data: [...] } and direct arrays.
            const payload = Array.isArray(response)
                ? response
                : response.data;

            if (!Array.isArray(payload)) {
                throw new Error(
                    "The server returned an unexpected organizations response."
                );
            }

            setOrganizations(payload.map(normalizeOrganization));
        } catch (err) {
            console.error("Error fetching organizations:", err);
            setError(
                getErrorMessage(err, "Unable to load organizations.")
            );

            if (!isRefresh) {
                setOrganizations([]);
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchOrganizations();
    }, []);

    // Search
    const filteredOrganizations = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return organizations;

        return organizations.filter((organization) => {
            const fields = [
                organization.name,
                organization.slug,
                organization.description,
                organization.ownerName,
                organization.ownerEmail,
                organization.status,
                organization.id,
            ];

            return fields.some((field) =>
                String(field ?? "").toLowerCase().includes(query)
            );
        });
    }, [organizations, search]);

    // Pagination
    const totalOrganizations = organizations.length;

    const activeOrganizations = organizations.filter(
        (organization) =>
            getOrganizationStatus(organization) === "ACTIVE"
    ).length;

    const inactiveOrganizations =
        totalOrganizations - activeOrganizations;

    const totalPages = Math.max(
        1,
        Math.ceil(filteredOrganizations.length / pageSize)
    );

    const safeCurrentPage = Math.min(currentPage, totalPages);

    const paginatedOrganizations = useMemo(() => {
        const start = (safeCurrentPage - 1) * pageSize;

        return filteredOrganizations.slice(start, start + pageSize);
    }, [filteredOrganizations, safeCurrentPage, pageSize]);

    const startResult = filteredOrganizations.length
        ? (safeCurrentPage - 1) * pageSize + 1
        : 0;

    const endResult = Math.min(
        safeCurrentPage * pageSize,
        filteredOrganizations.length
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [search, pageSize]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const handlePageChange = (page) => {
        setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    };

    const getPageNumbers = () => {
        const pages = new Set([
            1,
            totalPages,
            safeCurrentPage - 1,
            safeCurrentPage,
            safeCurrentPage + 1,
        ]);

        return [...pages]
            .filter((page) => page >= 1 && page <= totalPages)
            .sort((a, b) => a - b);
    };

    // Helpers
    const getInitial = (name) =>
        String(name || "O").trim().charAt(0).toUpperCase() || "O";

    const formatDate = (value) => {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const getStatusLabel = (organization) => {
        const status = getOrganizationStatus(organization);

        if (status === "ACTIVE") return "Active";
        if (status === "SUSPENDED") return "Suspended";
        if (status === "CLOSED") return "Closed";

        return "Unknown";
    };

    const openStatusModal = (organization) => {
        const status = getOrganizationStatus(organization);

        // Closed organizations cannot be reactivated or suspended.
        if (status === "CLOSED" || status === "UNKNOWN") return;

        setSelectedOrganization(organization);
        setShowStatusModal(true);
    };

    const closeStatusModal = () => {
        if (updatingStatus) return;

        setShowStatusModal(false);
        setSelectedOrganization(null);
    };

    // Activate or suspend an organization.
    const handleStatusChange = async () => {
        if (!selectedOrganization || updatingStatus) return;

        const currentStatus = getOrganizationStatus(
            selectedOrganization
        );

        if (currentStatus === "CLOSED" || currentStatus === "UNKNOWN") {
            setError("This organization's status cannot be changed.");
            closeStatusModal();
            return;
        }

        const isActivating = currentStatus !== "ACTIVE";

        setUpdatingStatus(true);
        setError("");

        try {
            const response = isActivating
                ? await activateOrganization(selectedOrganization.id)
                : await deactivateOrganization(selectedOrganization.id);

            if (response?.success === false) {
                throw new Error(
                    response?.message ||
                        "Failed to update organization status."
                );
            }

            // Prefer the status returned by the server when available.
            const responseData = response?.data;
            const returnedStatus = String(
                responseData?.status || ""
            ).toUpperCase();

            const nextStatus = [
                "ACTIVE",
                "SUSPENDED",
                "CLOSED",
            ].includes(returnedStatus)
                ? returnedStatus
                : isActivating
                  ? "ACTIVE"
                  : "SUSPENDED";

            setOrganizations((current) =>
                current.map((organization) =>
                    organization.id === selectedOrganization.id
                        ? {
                              ...organization,
                              ...(responseData &&
                              typeof responseData === "object"
                                  ? responseData
                                  : {}),
                              status: nextStatus,
                              active: nextStatus === "ACTIVE",
                          }
                        : organization
                )
            );

            setShowStatusModal(false);
            setSelectedOrganization(null);
        } catch (err) {
            console.error(
                "Error updating organization status:",
                err
            );
            setError(
                getErrorMessage(
                    err,
                    "Unable to update organization status."
                )
            );
        } finally {
            setUpdatingStatus(false);
        }
    };

    const renderStatus = (organization) => {
        const status = getOrganizationStatus(organization);

        const Icon =
            status === "ACTIVE"
                ? CheckCircle
                : XCircle;

        return (
            <span
                className={`organization-status ${status.toLowerCase()}`}
            >
                <Icon size={14} />
                {getStatusLabel(organization)}
            </span>
        );
    };

    const renderActions = (organization, mobile = false) => {
        const status = getOrganizationStatus(organization);
        const canChangeStatus =
            status === "ACTIVE" || status === "SUSPENDED";

        return (
            <div
                className={
                    mobile
                        ? "organization-mobile-actions"
                        : "organization-actions"
                }
            >
                <button
                    type="button"
                    title="View organization"
                    aria-label={`View ${organization.name || "organization"}`}
                    onClick={() =>
                        navigate(`/admin/organizations/${organization.id}`)
                    }
                >
                    <Eye size={16} />
                    {mobile && "View"}
                </button>

                <button
                    type="button"
                    title="Edit organization"
                    aria-label={`Edit ${organization.name || "organization"}`}
                    onClick={() =>
                        navigate(
                            `/admin/organizations/${organization.id}/edit`
                        )
                    }
                >
                    <Pencil size={16} />
                    {mobile && "Edit"}
                </button>

                {canChangeStatus ? (
                    <button
                        type="button"
                        className={
                            status === "ACTIVE"
                                ? mobile
                                    ? "danger"
                                    : "deactivate-button"
                                : "activate-button"
                        }
                        onClick={() => openStatusModal(organization)}
                    >
                        {mobile &&
                            (status === "ACTIVE" ? (
                                <XCircle size={16} />
                            ) : (
                                <CheckCircle size={16} />
                            ))}
                        {status === "ACTIVE" ? "Deactivate" : "Activate"}
                    </button>
                ) : (
                    <button
                        type="button"
                        className="organization-locked-action"
                        disabled
                        title={
                            status === "CLOSED"
                                ? "Closed organizations cannot be reactivated"
                                : "Status is unavailable"
                        }
                    >
                        {status === "CLOSED" ? "Closed" : "Unavailable"}
                    </button>
                )}
            </div>
        );
    };

    const renderOrganizationName = (organization) => (
        <div className="organization-name-cell">
            <div className="organization-avatar">
                {getInitial(organization.name)}
            </div>

            <div>
                <strong>{organization.name || "Unnamed organization"}</strong>
                <span>ID: {organization.id ?? "—"}</span>
            </div>
        </div>
    );

    const renderOwner = (organization) =>
        organization.ownerId ? (
            <div className="organization-owner-cell">
                <div className="organization-owner-avatar">
                    {getInitial(organization.ownerName)}
                </div>

                <div className="organization-owner-info">
                    <strong>{organization.ownerName || "Owner"}</strong>
                    <span>{organization.ownerEmail || "No email"}</span>
                </div>
            </div>
        ) : (
            <div className="organization-no-owner">
                <UserRound size={16} />
                <span>No Owner Assigned</span>
            </div>
        );

    const openCreatePage = () =>
        navigate("/admin/organizations/new");

    return (
        <div className="organizations-page">
            {/* Header */}
            <header className="organizations-header">
                <div className="organizations-title-row">
                    <div className="organizations-title-icon">
                        <Building2 size={22} />
                    </div>

                    <div>
                        <h1>Organizations</h1>
                        <p>
                            Manage organizations across the RentFlow platform.
                        </p>
                    </div>
                </div>

                <div className="organizations-header-actions">
                    <button
                        type="button"
                        className="organizations-refresh-btn"
                        onClick={() => fetchOrganizations(true)}
                        disabled={loading || refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={
                                refreshing ? "organizations-spin" : ""
                            }
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="organizations-create-btn"
                        onClick={openCreatePage}
                    >
                        <Plus size={17} />
                        Create Organization
                    </button>
                </div>
            </header>

            {/* Error */}
            {error && (
                <div className="organizations-error" role="alert">
                    <div className="organizations-error-content">
                        <XCircle size={19} />
                        <span>{error}</span>
                    </div>

                    <button
                        type="button"
                        onClick={() => fetchOrganizations()}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Summary cards */}
            {!loading && !error && (
                <section className="organizations-summary">
                    <div className="organizations-summary-card">
                        <div className="organizations-summary-icon">
                            <Building2 size={19} />
                        </div>
                        <div>
                            <span>Total Organizations</span>
                            <strong>{totalOrganizations}</strong>
                        </div>
                    </div>

                    <div className="organizations-summary-card">
                        <div className="organizations-summary-icon success">
                            <ShieldCheck size={19} />
                        </div>
                        <div>
                            <span>Active Organizations</span>
                            <strong>{activeOrganizations}</strong>
                        </div>
                    </div>

                    <div className="organizations-summary-card">
                        <div className="organizations-summary-icon">
                            <XCircle size={19} />
                        </div>
                        <div>
                            <span>Inactive Organizations</span>
                            <strong>{inactiveOrganizations}</strong>
                        </div>
                    </div>
                </section>
            )}

            {/* Search toolbar */}
            {!loading && !error && organizations.length > 0 && (
                <div className="organizations-toolbar">
                    <div className="organizations-search">
                        <Search size={17} />

                        <input
                            type="search"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search organization, owner, email..."
                            aria-label="Search organizations"
                        />

                        {search && (
                            <button
                                type="button"
                                className="organizations-search-clear"
                                onClick={() => setSearch("")}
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

            {/* Loading state */}
            {loading && (
                <div className="organizations-table-container">
                    <div className="organizations-table">
                        <div className="organizations-table-head">
                            <span>Organization</span>
                            <span>Owner</span>
                            <span>Slug</span>
                            <span>Description</span>
                            <span>Created</span>
                            <span>Status</span>
                            <span>Actions</span>
                        </div>

                        {Array.from({ length: 6 }).map((_, index) => (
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

            {/* No organizations */}
            {!loading && !error && organizations.length === 0 && (
                <div className="organizations-empty">
                    <div className="organizations-empty-icon">
                        <Building2 size={30} />
                    </div>

                    <h2>No organizations found</h2>
                    <p>
                        There are currently no organizations on the platform.
                    </p>

                    <button type="button" onClick={openCreatePage}>
                        <Plus size={17} />
                        Create Organization
                    </button>
                </div>
            )}

            {/* No search results */}
            {!loading &&
                !error &&
                organizations.length > 0 &&
                filteredOrganizations.length === 0 && (
                    <div className="organizations-empty search-empty">
                        <div className="organizations-empty-icon">
                            <Search size={28} />
                        </div>

                        <h2>No matching organizations</h2>
                        <p>
                            Try a different organization name, slug,
                            description, owner name, or email.
                        </p>

                        <button
                            type="button"
                            onClick={() => setSearch("")}
                        >
                            Clear Search
                        </button>
                    </div>
                )}

            {/* Desktop table */}
            {!loading &&
                !error &&
                filteredOrganizations.length > 0 && (
                    <div className="organizations-table-container">
                        <div className="organizations-table">
                            <div className="organizations-table-head">
                                <span>Organization</span>
                                <span>Owner</span>
                                <span>Slug</span>
                                <span>Description</span>
                                <span>Created</span>
                                <span>Status</span>
                                <span>Actions</span>
                            </div>

                            {paginatedOrganizations.map((organization) => (
                                <div
                                    className="organizations-table-row"
                                    key={organization.id}
                                >
                                    {renderOrganizationName(organization)}

                                    {renderOwner(organization)}

                                    <div className="organization-slug">
                                        {organization.slug || "—"}
                                    </div>

                                    <div className="organization-description">
                                        {organization.description ||
                                            "No description"}
                                    </div>

                                    <div className="organization-created">
                                        {formatDate(organization.createdAt)}
                                    </div>

                                    <div>{renderStatus(organization)}</div>

                                    {renderActions(organization)}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

            {/* Mobile cards */}
            {!loading &&
                !error &&
                filteredOrganizations.length > 0 && (
                    <div className="organizations-mobile-list">
                        {paginatedOrganizations.map((organization) => (
                            <article
                                className="organization-mobile-card"
                                key={organization.id}
                            >
                                <div className="organization-mobile-top">
                                    {renderOrganizationName(organization)}
                                    {renderStatus(organization)}
                                </div>

                                <div className="organization-mobile-details">
                                    <div>
                                        <span>Owner</span>
                                        {organization.ownerId ? (
                                            <div className="organization-mobile-owner">
                                                <div className="organization-owner-avatar">
                                                    {getInitial(
                                                        organization.ownerName
                                                    )}
                                                </div>

                                                <div className="organization-mobile-owner-info">
                                                    <strong>
                                                        {organization.ownerName ||
                                                            "Owner"}
                                                    </strong>
                                                    <span>
                                                        {organization.ownerEmail ||
                                                            "No email"}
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
                                        <span>Slug</span>
                                        <strong>
                                            {organization.slug || "—"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Created</span>
                                        <strong>
                                            {formatDate(
                                                organization.createdAt
                                            )}
                                        </strong>
                                    </div>

                                    <div className="full">
                                        <span>Description</span>
                                        <strong>
                                            {organization.description ||
                                                "No description"}
                                        </strong>
                                    </div>
                                </div>

                                {renderActions(organization, true)}
                            </article>
                        ))}
                    </div>
                )}

            {/* Pagination */}
            {!loading &&
                !error &&
                filteredOrganizations.length > 0 && (
                    <div className="organizations-pagination">
                        <div className="organizations-pagination-info">
                            <span>
                                Showing <strong>{startResult}</strong>–
                                <strong>{endResult}</strong> of{" "}
                                <strong>
                                    {filteredOrganizations.length}
                                </strong>{" "}
                                organizations
                            </span>

                            <label className="organizations-page-size">
                                <span>Rows per page</span>

                                <select
                                    value={pageSize}
                                    onChange={(event) =>
                                        setPageSize(
                                            Number(event.target.value)
                                        )
                                    }
                                    aria-label="Organizations per page"
                                >
                                    {PAGE_SIZES.map((size) => (
                                        <option key={size} value={size}>
                                            {size}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        <nav
                            className="organizations-pagination-controls"
                            aria-label="Organization pagination"
                        >
                            <button
                                type="button"
                                className="organizations-page-button"
                                onClick={() =>
                                    handlePageChange(safeCurrentPage - 1)
                                }
                                disabled={safeCurrentPage === 1}
                            >
                                Previous
                            </button>

                            {getPageNumbers().map((page, index, pages) => (
                                <Fragment key={page}>
                                    {index > 0 &&
                                        page - pages[index - 1] > 1 && (
                                            <span className="organizations-pagination-ellipsis">
                                                …
                                            </span>
                                        )}

                                    <button
                                        type="button"
                                        className={`organizations-page-button ${
                                            safeCurrentPage === page
                                                ? "active"
                                                : ""
                                        }`}
                                        onClick={() =>
                                            handlePageChange(page)
                                        }
                                        aria-current={
                                            safeCurrentPage === page
                                                ? "page"
                                                : undefined
                                        }
                                        aria-label={`Page ${page}`}
                                    >
                                        {page}
                                    </button>
                                </Fragment>
                            ))}

                            <button
                                type="button"
                                className="organizations-page-button"
                                onClick={() =>
                                    handlePageChange(safeCurrentPage + 1)
                                }
                                disabled={
                                    safeCurrentPage === totalPages
                                }
                            >
                                Next
                            </button>
                        </nav>
                    </div>
                )}

            {/* Activate / deactivate confirmation */}
            {showStatusModal && selectedOrganization && (
                <div
                    className="organization-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeStatusModal();
                        }
                    }}
                >
                    <div
                        className="organization-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="organization-modal-title"
                    >
                        <div className="organization-modal-icon">
                            {getOrganizationStatus(
                                selectedOrganization
                            ) === "ACTIVE" ? (
                                <XCircle size={25} />
                            ) : (
                                <CheckCircle size={25} />
                            )}
                        </div>

                        <h2 id="organization-modal-title">
                            {getOrganizationStatus(
                                selectedOrganization
                            ) === "ACTIVE"
                                ? "Deactivate Organization?"
                                : "Activate Organization?"}
                        </h2>

                        <p>
                            Are you sure you want to{" "}
                            {getOrganizationStatus(selectedOrganization) ===
                            "ACTIVE"
                                ? "deactivate"
                                : "activate"}{" "}
                            <strong>
                                {selectedOrganization.name}
                            </strong>
                            ?
                        </p>

                        {getOrganizationStatus(selectedOrganization) ===
                            "ACTIVE" && (
                            <p className="organization-modal-warning">
                                This organization will become suspended.
                                You can activate it again later.
                            </p>
                        )}

                        {getOrganizationStatus(selectedOrganization) ===
                            "SUSPENDED" && (
                            <p className="organization-modal-success">
                                This organization will become active again.
                            </p>
                        )}

                        <div className="organization-modal-actions">
                            <button
                                type="button"
                                className="organization-cancel-button"
                                onClick={closeStatusModal}
                                disabled={updatingStatus}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className={
                                    getOrganizationStatus(
                                        selectedOrganization
                                    ) === "ACTIVE"
                                        ? "organization-confirm-deactivate"
                                        : "organization-confirm-activate"
                                }
                                onClick={handleStatusChange}
                                disabled={updatingStatus}
                            >
                                {updatingStatus ? (
                                    <>
                                        <RefreshCw
                                            size={15}
                                            className="organizations-spin"
                                        />
                                        Updating...
                                    </>
                                ) : getOrganizationStatus(
                                      selectedOrganization
                                  ) === "ACTIVE" ? (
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
