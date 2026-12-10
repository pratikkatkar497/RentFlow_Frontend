
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";

import { getRecentAuditLogs } from "../../../services/auditLogService";
import "./AdminAuditLogs.css";

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const extractAuditLogs = (response) => {
  if (response?.success === false) {
    throw new Error(response.message || "Could not load audit logs.");
  }

  let data = response?.data ?? response;

  if (data?.success === false) {
    throw new Error(data.message || "Could not load audit logs.");
  }

  if (data?.data !== undefined) {
    data = data.data;
  }

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.items)) return data.items;

  throw new Error("The audit log response has an unexpected format.");
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

const displayValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  return String(value);
};

const getOutcomeClass = (outcome) => {
  if (outcome === "SUCCESS") return "success";
  if (outcome === "FAILURE") return "failure";
  return "unknown";
};

function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [outcome, setOutcome] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);

  const loadLogs = useCallback(async (isRefresh = false) => {
    const requestId = ++requestIdRef.current;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await getRecentAuditLogs();
      const records = extractAuditLogs(response);

      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      setLogs(records);
      setCurrentPage(1);
    } catch (requestError) {
      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to load audit logs. Check your connection and permissions.",
      );
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadLogs();

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, [loadLogs]);

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return logs.filter((log) => {
      const matchesOutcome =
        outcome === "ALL" || log.outcome === outcome;

      if (!matchesOutcome) return false;
      if (!query) return true;

      const searchableText = [
        log.actorEmail,
        log.actorRole,
        log.action,
        log.endpoint,
        log.httpMethod,
        log.details,
        log.outcome,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [logs, search, outcome]);

  const statistics = useMemo(() => {
    const successful = logs.filter(
      (log) => log.outcome === "SUCCESS",
    ).length;

    const failed = logs.filter(
      (log) => log.outcome === "FAILURE",
    ).length;

    return {
      total: logs.length,
      successful,
      failed,
    };
  }, [logs]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredLogs.length / pageSize),
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedLogs = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredLogs.slice(startIndex, startIndex + pageSize);
  }, [filteredLogs, safePage, pageSize]);

  const pageNumbers = useMemo(() => {
    const start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + 4);
    const adjustedStart = Math.max(1, end - 4);

    return Array.from(
      { length: end - adjustedStart + 1 },
      (_, index) => adjustedStart + index,
    );
  }, [safePage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, outcome, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const handleRefresh = () => {
    if (!loading && !refreshing) {
      loadLogs(true);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setOutcome("ALL");
    setCurrentPage(1);
  };

  const firstRecord =
    filteredLogs.length === 0 ? 0 : (safePage - 1) * pageSize + 1;

  const lastRecord = Math.min(
    safePage * pageSize,
    filteredLogs.length,
  );

  return (
    <main className="admin-audit-page">
      <header className="admin-audit-header">
        <div className="admin-audit-heading-copy">
          <div className="admin-audit-eyebrow">
            <ShieldCheck size={15} />
            PLATFORM SECURITY
          </div>

          <h1>Audit Logs</h1>

          <p>
            Monitor administrative activity and review security-related
            events across the RentFlow platform.
          </p>
        </div>

        <button
          type="button"
          className="admin-audit-refresh"
          onClick={handleRefresh}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "admin-audit-spinning" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh logs"}
        </button>
      </header>

      {error && (
        <div className="admin-audit-error" role="alert">
          <AlertCircle size={18} />

          <span>{error}</span>

          <button
            type="button"
            onClick={() => loadLogs(true)}
            disabled={loading || refreshing}
          >
            Try again
          </button>

          <button
            type="button"
            className="admin-audit-dismiss"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <section
        className="admin-audit-stats"
        aria-label="Audit log statistics"
      >
        <article className="admin-audit-stat-card">
          <div className="admin-audit-stat-icon">
            <Activity size={21} />
          </div>
          <div className="admin-audit-stat-content">
            <p>Total records loaded</p>
            <h2>{statistics.total.toLocaleString("en-IN")}</h2>
          </div>
        </article>

        <article className="admin-audit-stat-card">
          <div className="admin-audit-stat-icon success">
            <CheckCircle2 size={21} />
          </div>
          <div className="admin-audit-stat-content">
            <p>Successful actions</p>
            <h2>{statistics.successful.toLocaleString("en-IN")}</h2>
          </div>
        </article>

        <article className="admin-audit-stat-card">
          <div className="admin-audit-stat-icon failure">
            <XCircle size={21} />
          </div>
          <div className="admin-audit-stat-content">
            <p>Failed actions</p>
            <h2>{statistics.failed.toLocaleString("en-IN")}</h2>
          </div>
        </article>
      </section>

      <section className="admin-audit-panel">
        <div className="admin-audit-toolbar">
          <div className="admin-audit-toolbar-heading">
            <div>
              <span className="admin-audit-section-label">
                ACTIVITY HISTORY
              </span>
              <h2>Recent activity</h2>
              <p>Search and review recorded platform events.</p>
            </div>
          </div>

          <div className="admin-audit-controls">
            <label className="admin-audit-search">
              <Search size={17} />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search actor, action, endpoint..."
                aria-label="Search audit logs"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </label>

            <select
              value={outcome}
              onChange={(event) => setOutcome(event.target.value)}
              aria-label="Filter by result"
            >
              <option value="ALL">All results</option>
              <option value="SUCCESS">Success</option>
              <option value="FAILURE">Failure</option>
            </select>
          </div>
        </div>

        <div className="admin-audit-active-filters">
          <span>
            {filteredLogs.length.toLocaleString("en-IN")} matching records
          </span>

          {(search || outcome !== "ALL") && (
            <button type="button" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        <div className="admin-audit-table-wrap">
          {loading ? (
            <div className="admin-audit-state" role="status">
              <RefreshCw
                size={23}
                className="admin-audit-spinning"
              />
              <h3>Loading audit logs</h3>
              <p>Retrieving recent platform activity...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="admin-audit-state">
              <span className="admin-audit-state-icon">
                <ShieldCheck size={26} />
              </span>

              <h3>
                {logs.length === 0
                  ? "No audit logs available"
                  : "No matching records"}
              </h3>

              <p>
                {logs.length === 0
                  ? "Audit records will appear here when platform activity is recorded."
                  : "Try changing your search term or result filter."}
              </p>

              {(search || outcome !== "ALL") && (
                <button
                  type="button"
                  className="admin-audit-clear-button"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="admin-audit-table-scroll">
              <table className="admin-audit-table">
                <thead>
                  <tr>
                    <th>Date &amp; time</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Request</th>
                    <th>Result</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedLogs.map((log, index) => (
                    <tr
                      key={
                        log.id ??
                        `${log.createdAt}-${log.endpoint}-${index}`
                      }
                    >
                      <td className="admin-audit-date">
                        <strong>{formatDate(log.createdAt)}</strong>
                      </td>

                      <td className="admin-audit-actor">
                        <strong>{displayValue(log.actorEmail)}</strong>
                        <small>{displayValue(log.actorRole)}</small>
                      </td>

                      <td className="admin-audit-action">
                        {displayValue(log.action)}
                      </td>

                      <td className="admin-audit-request">
                        <span className="admin-audit-method">
                          {displayValue(log.httpMethod)}
                        </span>
                        <small>{displayValue(log.endpoint)}</small>
                      </td>

                      <td>
                        <span
                          className={`admin-audit-status ${getOutcomeClass(
                            log.outcome,
                          )}`}
                        >
                          {displayValue(log.outcome)}
                        </span>
                      </td>

                      <td className="admin-audit-details">
                        {displayValue(log.details)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!loading && filteredLogs.length > 0 && (
          <footer className="admin-audit-footer">
            <div className="admin-audit-footer-summary">
              Showing <strong>{firstRecord}–{lastRecord}</strong> of{" "}
              <strong>{filteredLogs.length}</strong> matching records
              {filteredLogs.length !== logs.length && (
                <span> ({logs.length} total loaded)</span>
              )}
            </div>

            <div className="admin-audit-pagination">
              <label className="admin-audit-page-size">
                <span>Rows</span>
                <select
                  value={pageSize}
                  onChange={(event) => setPageSize(Number(event.target.value))}
                  aria-label="Records per page"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="admin-audit-page-button"
                onClick={() =>
                  setCurrentPage((page) => Math.max(1, page - 1))
                }
                disabled={safePage === 1}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>

              {pageNumbers.map((page) => (
                <button
                  type="button"
                  key={page}
                  className={`admin-audit-page-button ${
                    safePage === page ? "current" : ""
                  }`}
                  onClick={() => setCurrentPage(page)}
                  aria-current={safePage === page ? "page" : undefined}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                className="admin-audit-page-button"
                onClick={() =>
                  setCurrentPage((page) => Math.min(totalPages, page + 1))
                }
                disabled={safePage === totalPages}
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </footer>
        )}
      </section>

      <p className="admin-audit-limit-note">
        This view displays the records returned by the current audit log API.
        Pagination and filters are applied to the records loaded from the server.
      </p>
    </main>
  );
}

export default AdminAuditLogs;
