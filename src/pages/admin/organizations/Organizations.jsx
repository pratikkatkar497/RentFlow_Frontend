
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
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
    X,
    XCircle,
} from "lucide-react";
import {
    activateOrganization,
    deactivateOrganization,
    getOrganizations,
} from "../../../services/adminOrganizationService";
import "./Organizations.css";

const PAGE_SIZES = [10, 20, 50];

const getStatus = (organization) => {
    const status = String(organization?.status || "").toUpperCase();

    if (["ACTIVE", "SUSPENDED", "CLOSED"].includes(status)) return status;
    if (organization?.active === true) return "ACTIVE";
    if (organization?.active === false) return "SUSPENDED";

    return "UNKNOWN";
};

const normalizeOrganization = (organization) => ({
    ...organization,
    status: getStatus(organization),
    active: getStatus(organization) === "ACTIVE",
});

const unwrapOrganizations = (response) => {
    let data = response?.data ?? response;

    if (data?.success === false) {
        throw new Error(data.message || "Failed to fetch organizations.");
    }

    if (data?.data !== undefined) data = data.data;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.items)) return data.items;

    throw new Error("The server returned an unexpected organizations response.");
};

const getErrorMessage = (error, fallback) => {
    const status = error?.response?.status;

    if (status === 401) return "Your session has expired. Please log in again.";
    if (status === 403) return "You do not have permission to perform this action.";

    return error?.response?.data?.message || error?.message || fallback;
};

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

const getInitial = (value) =>
    String(value || "O").trim().charAt(0).toUpperCase() || "O";

const Organizations = () => {
    const navigate = useNavigate();

    const [organizations, setOrganizations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [selectedOrganization, setSelectedOrganization] = useState(null);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const statusLockRef = useRef(false);

    const fetchOrganizations = useCallback(async (isRefresh = false) => {
        const requestId = ++requestIdRef.current;

        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        setError("");

        try {
            const response = await getOrganizations();
            const records = unwrapOrganizations(response);

            if (!mountedRef.current || requestId !== requestIdRef.current) return;

            setOrganizations(records.map(normalizeOrganization));
        } catch (err) {
            if (!mountedRef.current || requestId !== requestIdRef.current) return;

            setError(getErrorMessage(err, "Unable to load organizations."));
            if (!isRefresh) setOrganizations([]);
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        fetchOrganizations();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [fetchOrganizations]);

    const filteredOrganizations = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return organizations;

        return organizations.filter((organization) =>
            [
                organization.name,
                organization.slug,
                organization.description,
                organization.ownerName,
                organization.ownerEmail,
                organization.status,
                organization.id,
            ].some((value) => String(value ?? "").toLowerCase().includes(query))
        );
    }, [organizations, search]);

    const activeCount = useMemo(
        () => organizations.filter((item) => getStatus(item) === "ACTIVE").length,
        [organizations]
    );

    const inactiveCount = organizations.length - activeCount;
    const totalPages = Math.max(1, Math.ceil(filteredOrganizations.length / pageSize));
    const safePage = Math.min(currentPage, totalPages);

    const pageOrganizations = useMemo(() => {
        const start = (safePage - 1) * pageSize;
        return filteredOrganizations.slice(start, start + pageSize);
    }, [filteredOrganizations, safePage, pageSize]);

    useEffect(() => {
        setCurrentPage(1);
    }, [search, pageSize]);

    useEffect(() => {
        if (currentPage > totalPages) setCurrentPage(totalPages);
    }, [currentPage, totalPages]);

    const pageNumbers = useMemo(() => {
        const pages = new Set([1, totalPages, safePage - 1, safePage, safePage + 1]);
        return [...pages].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
    }, [safePage, totalPages]);

    const openStatusModal = (organization) => {
        const status = getStatus(organization);
        if (!["ACTIVE", "SUSPENDED"].includes(status)) return;

        setSelectedOrganization(organization);
        setShowStatusModal(true);
        setError("");
    };

    const closeStatusModal = () => {
        if (statusLockRef.current) return;
        setShowStatusModal(false);
        setSelectedOrganization(null);
    };

    const handleStatusChange = async () => {
        if (!selectedOrganization || statusLockRef.current) return;

        const currentStatus = getStatus(selectedOrganization);
        if (!["ACTIVE", "SUSPENDED"].includes(currentStatus)) return;

        const activating = currentStatus === "SUSPENDED";
        statusLockRef.current = true;
        setUpdatingStatus(true);
        setError("");
        setNotice("");

        try {
            const response = activating
                ? await activateOrganization(selectedOrganization.id)
                : await deactivateOrganization(selectedOrganization.id);

            if (response?.success === false || response?.data?.success === false) {
                throw new Error(
                    response?.message ||
                    response?.data?.message ||
                    "Failed to update organization status."
                );
            }

            const responseData = response?.data?.data ?? response?.data;
            const returnedStatus = String(responseData?.status || "").toUpperCase();
            const nextStatus = ["ACTIVE", "SUSPENDED", "CLOSED"].includes(returnedStatus)
                ? returnedStatus
                : activating ? "ACTIVE" : "SUSPENDED";

            setOrganizations((current) =>
                current.map((organization) =>
                    organization.id === selectedOrganization.id
                        ? {
                            ...organization,
                            ...(responseData && typeof responseData === "object" ? responseData : {}),
                            status: nextStatus,
                            active: nextStatus === "ACTIVE",
                        }
                        : organization
                )
            );

            setNotice(
                `${selectedOrganization.name || "Organization"} ${activating ? "activated" : "deactivated"} successfully.`
            );
            setShowStatusModal(false);
            setSelectedOrganization(null);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to update organization status."));
        } finally {
            statusLockRef.current = false;
            if (mountedRef.current) setUpdatingStatus(false);
        }
    };

    const renderStatus = (organization) => {
        const status = getStatus(organization);
        const Icon = status === "ACTIVE" ? CheckCircle : XCircle;
        const label = {
            ACTIVE: "Active",
            SUSPENDED: "Suspended",
            CLOSED: "Closed",
            UNKNOWN: "Unknown",
        }[status];

        return (
            <span className={`organization-status ${status.toLowerCase()}`}>
                <Icon size={14} />
                {label}
            </span>
        );
    };

    const renderName = (organization) => (
        <div className="organization-name-cell">
            <div className="organization-avatar">{getInitial(organization.name)}</div>
            <div className="organization-name-info">
                <strong>{organization.name || "Unnamed organization"}</strong>
                <span>ID: {organization.id ?? "—"}</span>
            </div>
        </div>
    );

    const renderOwner = (organization) => (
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
                <UserRound size={15} />
                No Owner Assigned
            </div>
        )
    );

    const renderActions = (organization, mobile = false) => {
        const status = getStatus(organization);
        const canChangeStatus = ["ACTIVE", "SUSPENDED"].includes(status);

        return (
            <div className={mobile ? "organization-mobile-actions" : "organization-actions"}>
                <button
                    type="button"
                    title="View organization"
                    aria-label={`View ${organization.name || "organization"}`}
                    onClick={() => navigate(`/admin/organizations/${organization.id}`)}
                >
                    <Eye size={15} />
                    {mobile && "View"}
                </button>
                <button
                    type="button"
                    title="Edit organization"
                    aria-label={`Edit ${organization.name || "organization"}`}
                    onClick={() => navigate(`/admin/organizations/${organization.id}/edit`)}
                >
                    <Pencil size={15} />
                    {mobile && "Edit"}
                </button>
                {canChangeStatus ? (
                    <button
                        type="button"
                        className={status === "ACTIVE" ? "deactivate-button" : "activate-button"}
                        onClick={() => openStatusModal(organization)}
                    >
                        {status === "ACTIVE" ? (
                            <><XCircle size={15} /> Deactivate</>
                        ) : (
                            <><CheckCircle size={15} /> Activate</>
                        )}
                    </button>
                ) : (
                    <button type="button" className="organization-locked-action" disabled>
                        {status === "CLOSED" ? "Closed" : "Unavailable"}
                    </button>
                )}
            </div>
        );
    };

    const startResult = filteredOrganizations.length ? (safePage - 1) * pageSize + 1 : 0;
    const endResult = Math.min(safePage * pageSize, filteredOrganizations.length);

    return (
        <main className="organizations-page">
            <header className="organizations-header">
                <div className="organizations-title-row">
                    <div className="organizations-title-icon"><Building2 size={22} /></div>
                    <div>
                        <span className="organizations-eyebrow">SUPER ADMIN / PLATFORM</span>
                        <h1>Organizations</h1>
                        <p>Manage organizations across the RentFlow platform.</p>
                    </div>
                </div>

                <div className="organizations-header-actions">
                    <button
                        type="button"
                        className="organizations-refresh-btn"
                        onClick={() => fetchOrganizations(true)}
                        disabled={loading || refreshing}
                    >
                        <RefreshCw size={16} className={refreshing ? "organizations-spin" : ""} />
                        Refresh
                    </button>
                    <button
                        type="button"
                        className="organizations-create-btn"
                        onClick={() => navigate("/admin/organizations/new")}
                    >
                        <Plus size={17} />
                        Create Organization
                    </button>
                </div>
            </header>

            {error && (
                <div className="organizations-alert error" role="alert">
                    <XCircle size={18} />
                    <span>{error}</span>
                    <button type="button" onClick={() => fetchOrganizations()}>
                        Retry
                    </button>
                </div>
            )}

            {notice && (
                <div className="organizations-alert success" role="status">
                    <CheckCircle size={18} />
                    <span>{notice}</span>
                    <button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">
                        <X size={17} />
                    </button>
                </div>
            )}

            {!loading && !error && (
                <section className="organizations-summary">
                    <article className="organizations-summary-card">
                        <div className="organizations-summary-icon"><Building2 size={19} /></div>
                        <div><span>Total Organizations</span><strong>{organizations.length}</strong></div>
                    </article>
                    <article className="organizations-summary-card">
                        <div className="organizations-summary-icon success"><ShieldCheck size={19} /></div>
                        <div><span>Active Organizations</span><strong>{activeCount}</strong></div>
                    </article>
                    <article className="organizations-summary-card">
                        <div className="organizations-summary-icon muted"><XCircle size={19} /></div>
                        <div><span>Inactive / Other</span><strong>{inactiveCount}</strong></div>
                    </article>
                </section>
            )}

            {!loading && !error && organizations.length > 0 && (
                <section className="organizations-toolbar">
                    <label className="organizations-search">
                        <Search size={17} />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search organization, owner, email..."
                            aria-label="Search organizations"
                        />
                        {search && (
                            <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                                <X size={15} />
                            </button>
                        )}
                    </label>
                    <span className="organizations-result-count">
                        {filteredOrganizations.length} {filteredOrganizations.length === 1 ? "result" : "results"}
                    </span>
                </section>
            )}

            {loading && (
                <section className="organizations-loading" aria-label="Loading organizations">
                    {Array.from({ length: 5 }, (_, index) => (
                        <div className="organizations-skeleton-row" key={index}>
                            <span /><span /><span /><span />
                        </div>
                    ))}
                </section>
            )}

            {!loading && !error && organizations.length === 0 && (
                <section className="organizations-empty">
                    <div className="organizations-empty-icon"><Building2 size={30} /></div>
                    <h2>No organizations yet</h2>
                    <p>Create the first organization to get started.</p>
                    <button type="button" onClick={() => navigate("/admin/organizations/new")}>
                        <Plus size={16} /> Create Organization
                    </button>
                </section>
            )}

            {!loading && !error && organizations.length > 0 && filteredOrganizations.length === 0 && (
                <section className="organizations-empty">
                    <div className="organizations-empty-icon"><Search size={28} /></div>
                    <h2>No matching organizations</h2>
                    <p>Try a different organization name, slug, owner name or email.</p>
                    <button type="button" onClick={() => setSearch("")}>Clear Search</button>
                </section>
            )}

            {!loading && !error && filteredOrganizations.length > 0 && (
                <>
                    <section className="organizations-table-container" aria-label="Organizations list">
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

                            {pageOrganizations.map((organization) => (
                                <div className="organizations-table-row" key={organization.id}>
                                    {renderName(organization)}
                                    {renderOwner(organization)}
                                    <div className="organization-slug">{organization.slug || "—"}</div>
                                    <div className="organization-description" title={organization.description || ""}>
                                        {organization.description || "No description"}
                                    </div>
                                    <div className="organization-created">{formatDate(organization.createdAt)}</div>
                                    <div>{renderStatus(organization)}</div>
                                    {renderActions(organization)}
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="organizations-mobile-list" aria-label="Organizations cards">
                        {pageOrganizations.map((organization) => (
                            <article className="organization-mobile-card" key={organization.id}>
                                <div className="organization-mobile-top">
                                    {renderName(organization)}
                                    {renderStatus(organization)}
                                </div>
                                <div className="organization-mobile-details">
                                    <div><span>Owner</span>{renderOwner(organization)}</div>
                                    <div><span>Slug</span><strong>{organization.slug || "—"}</strong></div>
                                    <div><span>Created</span><strong>{formatDate(organization.createdAt)}</strong></div>
                                    <div className="full"><span>Description</span><strong>{organization.description || "No description"}</strong></div>
                                </div>
                                {renderActions(organization, true)}
                            </article>
                        ))}
                    </section>

                    <footer className="organizations-pagination">
                        <div className="organizations-pagination-info">
                            <span>
                                Showing <strong>{startResult}–{endResult}</strong> of{" "}
                                <strong>{filteredOrganizations.length}</strong>
                            </span>
                            <label className="organizations-page-size">
                                Rows per page
                                <select
                                    value={pageSize}
                                    onChange={(event) => setPageSize(Number(event.target.value))}
                                >
                                    {PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
                                </select>
                            </label>
                        </div>

                        <nav className="organizations-pagination-controls" aria-label="Organization pagination">
                            <button
                                type="button"
                                className="organizations-page-button"
                                onClick={() => setCurrentPage(safePage - 1)}
                                disabled={safePage === 1}
                            >
                                Previous
                            </button>
                            {pageNumbers.map((page, index) => (
                                <Fragment key={page}>
                                    {index > 0 && page - pageNumbers[index - 1] > 1 && (
                                        <span className="organizations-pagination-ellipsis">…</span>
                                    )}
                                    <button
                                        type="button"
                                        className={`organizations-page-button ${safePage === page ? "active" : ""}`}
                                        onClick={() => setCurrentPage(page)}
                                        aria-current={safePage === page ? "page" : undefined}
                                    >
                                        {page}
                                    </button>
                                </Fragment>
                            ))}
                            <button
                                type="button"
                                className="organizations-page-button"
                                onClick={() => setCurrentPage(safePage + 1)}
                                disabled={safePage === totalPages}
                            >
                                Next
                            </button>
                        </nav>
                    </footer>
                </>
            )}

            {showStatusModal && selectedOrganization && (
                <div
                    className="organization-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeStatusModal();
                    }}
                >
                    <section
                        className="organization-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="organization-modal-title"
                    >
                        <div className={`organization-modal-icon ${getStatus(selectedOrganization) === "ACTIVE" ? "warning" : "success"}`}>
                            {getStatus(selectedOrganization) === "ACTIVE"
                                ? <XCircle size={24} />
                                : <CheckCircle size={24} />}
                        </div>
                        <h2 id="organization-modal-title">
                            {getStatus(selectedOrganization) === "ACTIVE" ? "Deactivate organization?" : "Activate organization?"}
                        </h2>
                        <p>
                            Are you sure you want to {getStatus(selectedOrganization) === "ACTIVE" ? "deactivate" : "activate"}{" "}
                            <strong>{selectedOrganization.name}</strong>?
                        </p>
                        <p className="organization-modal-note">
                            {getStatus(selectedOrganization) === "ACTIVE"
                                ? "The organization will become suspended. You can activate it again later."
                                : "The organization will become active again."}
                        </p>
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
                                className={getStatus(selectedOrganization) === "ACTIVE" ? "organization-confirm-deactivate" : "organization-confirm-activate"}
                                onClick={handleStatusChange}
                                disabled={updatingStatus}
                            >
                                {updatingStatus
                                    ? <><RefreshCw size={15} className="organizations-spin" /> Updating...</>
                                    : getStatus(selectedOrganization) === "ACTIVE"
                                        ? "Deactivate"
                                        : "Activate"}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
};

export default Organizations;
