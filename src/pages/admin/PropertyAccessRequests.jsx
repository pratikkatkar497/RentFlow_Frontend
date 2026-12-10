
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShieldCheck,
  XCircle,
  History,
  Search,
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
} from "lucide-react";

import {
  getIncomingPropertyAccessRequests,
  approvePropertyAccessRequest,
  rejectPropertyAccessRequest,
} from "../../services/propertyAccessRequestService";

import "./PropertyAccessRequests.css";

const PAGE_SIZE = 8;

const FILTERS = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Cancelled", value: "CANCELLED" },
];

const getStatus = (status) => String(status || "PENDING").toUpperCase();

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

const extractRequests = (response) => {
  if (response?.success === false) {
    throw new Error(response.message || "Unable to load access requests.");
  }

  let data = response?.data ?? response;

  if (data?.success === false) {
    throw new Error(data.message || "Unable to load access requests.");
  }

  if (data?.data !== undefined) data = data.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.items)) return data.items;

  throw new Error("The server returned an unexpected access-request response.");
};

const getStatusIcon = (status) => {
  switch (status) {
    case "PENDING":
      return <Clock3 size={13} />;
    case "APPROVED":
      return <CheckCircle2 size={13} />;
    case "REJECTED":
    case "CANCELLED":
      return <XCircle size={13} />;
    default:
      return <History size={13} />;
  }
};

const PropertyAccessRequests = () => {
  const [requests, setRequests] = useState([]);
  const [notes, setNotes] = useState({});
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);
  const processingRef = useRef(false);

  const loadRequests = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++requestIdRef.current;

    if (!silent) setLoading(true);
    setError("");

    try {
      const response = await getIncomingPropertyAccessRequests();
      const data = extractRequests(response);

      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      setRequests(data);
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setError(getErrorMessage(err));
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadRequests();

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, [loadRequests]);

  const counts = useMemo(() => {
    const result = {
      ALL: requests.length,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      CANCELLED: 0,
    };

    requests.forEach((request) => {
      const status = getStatus(request.status);
      if (Object.prototype.hasOwnProperty.call(result, status)) {
        result[status] += 1;
      }
    });

    return result;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesStatus =
        filter === "ALL" || getStatus(request.status) === filter;

      if (!matchesStatus) return false;
      if (!query) return true;

      const searchable = [
        request.id,
        request.propertyName,
        request.propertyId,
        request.requestingOrganizationName,
        request.requestingUserName,
        request.requestMessage,
        request.reviewNote,
      ]
        .filter((value) => value !== null && value !== undefined)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [requests, filter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / PAGE_SIZE));

  const visibleRequests = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRequests.slice(start, start + PAGE_SIZE);
  }, [filteredRequests, currentPage]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  const handleFilterChange = (value) => {
    setFilter(value);
    setCurrentPage(1);
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleReview = async (request, action) => {
    const requestId = request?.id;

    if (!requestId || processingRef.current) return;
    if (getStatus(request.status) !== "PENDING") return;

    const actionLabel = action === "approve" ? "approve" : "reject";
    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} property access request #${requestId}?`
    );

    if (!confirmed) return;

    processingRef.current = true;
    setProcessingId(requestId);
    setError("");
    setSuccess("");

    try {
      const note = notes[requestId] || "";

      if (action === "approve") {
        await approvePropertyAccessRequest(requestId, note);
      } else {
        await rejectPropertyAccessRequest(requestId, note);
      }

      if (!mountedRef.current) return;

      setNotes((current) => {
        const updated = { ...current };
        delete updated[requestId];
        return updated;
      });

      setSuccess(
        `Request #${requestId} was ${
          action === "approve" ? "approved" : "rejected"
        } successfully.`
      );

      await loadRequests({ silent: true });
    } catch (err) {
      if (mountedRef.current) setError(getErrorMessage(err));
    } finally {
      processingRef.current = false;

      if (mountedRef.current) {
        setProcessingId(null);
      }
    }
  };

  const renderStatus = (status) => {
    const normalizedStatus = getStatus(status);

    return (
      <span
        className={`property-access-status status-${normalizedStatus.toLowerCase()}`}
      >
        {getStatusIcon(normalizedStatus)}
        {normalizedStatus}
      </span>
    );
  };

  const pageStart =
    filteredRequests.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const pageEnd = Math.min(currentPage * PAGE_SIZE, filteredRequests.length);

  return (
    <main className="property-access-page">
      <header className="property-access-header">
        <div className="property-access-heading">
          <div className="property-access-eyebrow">
            <ShieldCheck size={16} />
            SUPER ADMIN CONTROL
          </div>

          <h1>Property Access Requests</h1>

          <p>
            Review access requests submitted by organizations and manage
            property-level permissions. Unit permissions remain governed by
            existing unit ownership and authorization rules.
          </p>
        </div>

        <button
          type="button"
          className="property-access-refresh"
          onClick={() => loadRequests()}
          disabled={loading || processingId !== null}
        >
          <RefreshCw size={16} className={loading ? "is-spinning" : ""} />
          Refresh
        </button>
      </header>

      <section className="property-access-summary-grid">
        <div className="property-access-summary">
          <div className="property-access-summary-icon">
            <History size={21} />
          </div>
          <div>
            <span>Total requests</span>
            <strong>{loading ? "…" : counts.ALL}</strong>
          </div>
        </div>

        <div className="property-access-summary">
          <div className="property-access-summary-icon pending-icon">
            <Clock3 size={21} />
          </div>
          <div>
            <span>Pending</span>
            <strong>{loading ? "…" : counts.PENDING}</strong>
          </div>
        </div>

        <div className="property-access-summary">
          <div className="property-access-summary-icon approved-icon">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Approved</span>
            <strong>{loading ? "…" : counts.APPROVED}</strong>
          </div>
        </div>

        <div className="property-access-summary">
          <div className="property-access-summary-icon rejected-icon">
            <XCircle size={21} />
          </div>
          <div>
            <span>Rejected</span>
            <strong>{loading ? "…" : counts.REJECTED}</strong>
          </div>
        </div>
      </section>

      {error && (
        <div className="property-access-alert error" role="alert">
          <XCircle size={18} />
          <span>{error}</span>
          {!loading && (
            <button type="button" onClick={() => loadRequests()}>
              Retry
            </button>
          )}
        </div>
      )}

      {success && (
        <div className="property-access-alert success" role="status">
          <CheckCircle2 size={18} />
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess("")} aria-label="Dismiss success message">
            ×
          </button>
        </div>
      )}

      <section className="property-access-toolbar">
        <div className="property-access-filter-heading">
          <div>
            <h2>Request history</h2>
            <p>Search requests or filter them by their current status.</p>
          </div>
        </div>

        <div className="property-access-controls">
          <label className="property-access-search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Search property, organization, requester…"
              aria-label="Search property access requests"
            />
          </label>

          <div className="property-access-filters" aria-label="Filter requests by status">
            {FILTERS.map((item) => (
              <button
                type="button"
                key={item.value}
                className={
                  filter === item.value
                    ? "property-access-filter active"
                    : "property-access-filter"
                }
                onClick={() => handleFilterChange(item.value)}
                aria-pressed={filter === item.value}
              >
                {item.label}
                <span>{counts[item.value]}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {loading ? (
        <div className="property-access-loading">
          <div className="property-access-skeleton" />
          <div className="property-access-skeleton" />
          <div className="property-access-skeleton" />
        </div>
      ) : visibleRequests.length === 0 ? (
        <div className="property-access-empty">
          <div className="property-access-empty-icon">
            <Building2 size={28} />
          </div>
          <h2>
            {requests.length === 0
              ? "No requests found"
              : "No matching requests"}
          </h2>
          <p>
            {requests.length === 0
              ? "Property access requests submitted by organizations will appear here."
              : "Try changing your search or selecting another status filter."}
          </p>
          {(search || filter !== "ALL") && (
            <button
              type="button"
              className="property-access-clear"
              onClick={() => {
                setSearch("");
                setFilter("ALL");
                setCurrentPage(1);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <section className="property-access-list" aria-label="Property access requests">
            {visibleRequests.map((request) => {
              const busy = processingId === request.id;
              const status = getStatus(request.status);
              const isPending = status === "PENDING";

              return (
                <article className="property-access-card" key={request.id}>
                  <div className="property-access-card-header">
                    <div className="property-access-property-icon">
                      <Building2 size={22} />
                    </div>

                    <div className="property-access-card-title">
                      <span className="property-access-request-id">
                        REQUEST #{request.id}
                      </span>

                      <h3>
                        {request.propertyName ||
                          `Property #${request.propertyId ?? "—"}`}
                      </h3>

                      {renderStatus(status)}
                    </div>
                  </div>

                  <div className="property-access-details">
                    <div>
                      <span>Requesting organization</span>
                      <strong>{request.requestingOrganizationName || "—"}</strong>
                    </div>

                    <div>
                      <span>Requested by</span>
                      <strong>{request.requestingUserName || "—"}</strong>
                    </div>

                    <div>
                      <span>Requested on</span>
                      <strong>{formatDate(request.requestedAt)}</strong>
                    </div>

                    <div>
                      <span>Property ID</span>
                      <strong>{request.propertyId ?? "—"}</strong>
                    </div>
                  </div>

                  <div className="property-access-message">
                    <span>Request message</span>
                    <p>{request.requestMessage || "No message was provided."}</p>
                  </div>

                  {!isPending && (
                    <div className="property-access-review-info">
                      <div>
                        <span>Reviewed on</span>
                        <strong>{formatDate(request.reviewedAt)}</strong>
                      </div>

                      <div className="property-access-review-note">
                        <span>Review note</span>
                        <p>{request.reviewNote || "No review note was provided."}</p>
                      </div>
                    </div>
                  )}

                  {isPending && (
                    <div className="property-access-review-form">
                      <label
                        className="property-access-note-label"
                        htmlFor={`review-note-${request.id}`}
                      >
                        <MessageSquareText size={14} />
                        Review note <span>(optional)</span>
                      </label>

                      <textarea
                        id={`review-note-${request.id}`}
                        value={notes[request.id] || ""}
                        maxLength={1000}
                        rows={3}
                        placeholder="Add a note explaining this decision…"
                        disabled={processingId !== null}
                        onChange={(event) =>
                          setNotes((current) => ({
                            ...current,
                            [request.id]: event.target.value,
                          }))
                        }
                      />

                      <div className="property-access-note-footer">
                        <span>Optional note sent with your decision</span>
                        <span>{(notes[request.id] || "").length}/1000</span>
                      </div>

                      <div className="property-access-actions">
                        <button
                          type="button"
                          className="property-access-reject"
                          onClick={() => handleReview(request, "reject")}
                          disabled={processingId !== null}
                        >
                          <XCircle size={16} />
                          {busy ? "Processing…" : "Reject request"}
                        </button>

                        <button
                          type="button"
                          className="property-access-approve"
                          onClick={() => handleReview(request, "approve")}
                          disabled={processingId !== null}
                        >
                          <CheckCircle2 size={16} />
                          {busy ? "Processing…" : "Approve request"}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </section>

          {filteredRequests.length > PAGE_SIZE && (
            <nav className="property-access-pagination" aria-label="Request pages">
              <span>
                Showing <strong>{pageStart}–{pageEnd}</strong> of{" "}
                <strong>{filteredRequests.length}</strong> requests
              </span>

              <div className="property-access-page-controls">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <span className="property-access-page-number">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  disabled={currentPage === totalPages}
                  aria-label="Next page"
                >
                  Next
                  <ChevronRight size={17} />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </main>
  );
};

export default PropertyAccessRequests;
