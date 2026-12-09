
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShieldCheck,
  XCircle,
  History,
} from "lucide-react";

import {
  getIncomingPropertyAccessRequests,
  approvePropertyAccessRequest,
  rejectPropertyAccessRequest,
} from "../../services/propertyAccessRequestService";

import "./PropertyAccessRequests.css";

const FILTERS = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Cancelled", value: "CANCELLED" },
];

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

const getRequests = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
};

const getStatus = (status) =>
  String(status || "PENDING").toUpperCase();

const PropertyAccessRequests = () => {
  const [requests, setRequests] = useState([]);
  const [notes, setNotes] = useState({});
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getIncomingPropertyAccessRequests();
      setRequests(getRequests(response));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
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
    if (filter === "ALL") return requests;

    return requests.filter(
      (request) => getStatus(request.status) === filter
    );
  }, [requests, filter]);

  const handleReview = async (request, action) => {
    const requestId = request.id;

    if (!requestId || processingId !== null) return;

    if (getStatus(request.status) !== "PENDING") return;

    const actionLabel = action === "approve" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} this property access request?`
    );

    if (!confirmed) return;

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

      // Reload so the updated status and review information are displayed.
      await loadRequests();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProcessingId(null);
    }
  };

  const renderStatus = (status) => {
    const normalizedStatus = getStatus(status);

    const icons = {
      PENDING: <Clock3 size={13} />,
      APPROVED: <CheckCircle2 size={13} />,
      REJECTED: <XCircle size={13} />,
      CANCELLED: <XCircle size={13} />,
    };

    return (
      <span
        className={`property-access-status status-${normalizedStatus.toLowerCase()}`}
      >
        {icons[normalizedStatus] || <History size={13} />}
        {normalizedStatus}
      </span>
    );
  };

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
            Review and track property access requests from all organizations.
            Approval grants property-level access only. Unit permissions
            remain subject to existing unit ownership and authorization rules.
          </p>
        </div>

        <button
          type="button"
          className="property-access-refresh"
          onClick={loadRequests}
          disabled={loading || processingId !== null}
        >
          <RefreshCw
            size={16}
            className={loading ? "is-spinning" : ""}
          />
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
        </div>
      )}

      {success && (
        <div className="property-access-alert success" role="status">
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      <section className="property-access-filter-section">
        <div>
          <h2>Request history</h2>
          <p>Filter requests by their current status.</p>
        </div>

        <div className="property-access-filters">
          {FILTERS.map((item) => (
            <button
              type="button"
              key={item.value}
              className={
                filter === item.value
                  ? "property-access-filter active"
                  : "property-access-filter"
              }
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span>{counts[item.value]}</span>
            </button>
          ))}
        </div>
      </section>

      {loading ? (
        <div className="property-access-empty">
          <RefreshCw size={25} className="is-spinning" />
          <p>Loading property access requests…</p>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="property-access-empty">
          <CheckCircle2 size={34} />
          <h2>
            {requests.length === 0
              ? "No requests found"
              : `No ${filter.toLowerCase()} requests`}
          </h2>
          <p>
            {requests.length === 0
              ? "No property access requests have been submitted yet."
              : "Try selecting another status filter."}
          </p>
        </div>
      ) : (
        <section className="property-access-list">
          {filteredRequests.map((request) => {
            const busy = processingId === request.id;
            const status = getStatus(request.status);
            const isPending = status === "PENDING";

            return (
              <article
                className="property-access-card"
                key={request.id}
              >
                <div className="property-access-card-header">
                  <div className="property-access-property-icon">
                    <Building2 size={22} />
                  </div>

                  <div className="property-access-card-title">
                    <span className="property-access-request-id">
                      REQUEST #{request.id}
                    </span>

                    <h2>
                      {request.propertyName ||
                        `Property #${request.propertyId ?? "—"}`}
                    </h2>

                    {renderStatus(status)}
                  </div>
                </div>

                <div className="property-access-details">
                  <div>
                    <span>Requesting organization</span>
                    <strong>
                      {request.requestingOrganizationName || "—"}
                    </strong>
                  </div>

                  <div>
                    <span>Requested by</span>
                    <strong>
                      {request.requestingUserName || "—"}
                    </strong>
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
                  <p>
                    {request.requestMessage ||
                      "No message was provided."}
                  </p>
                </div>

                {!isPending && (
                  <div className="property-access-review-info">
                    <div>
                      <span>Reviewed on</span>
                      <strong>{formatDate(request.reviewedAt)}</strong>
                    </div>

                    <div className="property-access-review-note">
                      <span>Review note</span>
                      <p>
                        {request.reviewNote ||
                          "No review note was provided."}
                      </p>
                    </div>
                  </div>
                )}

                {isPending && (
                  <>
                    <label
                      className="property-access-note-label"
                      htmlFor={`review-note-${request.id}`}
                    >
                      Review note (optional)
                    </label>

                    <textarea
                      id={`review-note-${request.id}`}
                      value={notes[request.id] || ""}
                      maxLength={1000}
                      rows={2}
                      placeholder="Add a note for this decision…"
                      disabled={busy || processingId !== null}
                      onChange={(event) =>
                        setNotes((current) => ({
                          ...current,
                          [request.id]: event.target.value,
                        }))
                      }
                    />

                    <div className="property-access-actions">
                      <button
                        type="button"
                        className="property-access-reject"
                        onClick={() => handleReview(request, "reject")}
                        disabled={processingId !== null}
                      >
                        <XCircle size={16} />
                        {busy ? "Processing…" : "Reject"}
                      </button>

                      <button
                        type="button"
                        className="property-access-approve"
                        onClick={() => handleReview(request, "approve")}
                        disabled={processingId !== null}
                      >
                        <CheckCircle2 size={16} />
                        {busy ? "Processing…" : "Approve"}
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
};

export default PropertyAccessRequests;
