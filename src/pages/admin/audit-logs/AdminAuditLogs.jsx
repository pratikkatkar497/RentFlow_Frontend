
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Activity,
    AlertCircle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    Search,
    ShieldCheck,
    XCircle,
} from "lucide-react";

import { getRecentAuditLogs } from "../../../services/auditLogService";
import "./AdminAuditLogs.css";

const PAGE_SIZE = 10;

function AdminAuditLogs() {
    const [logs, setLogs] = useState([]);
    const [search, setSearch] = useState("");
    const [outcome, setOutcome] = useState("ALL");
    const [currentPage, setCurrentPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadLogs = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await getRecentAuditLogs();

            if (response?.success && Array.isArray(response.data)) {
                setLogs(response.data);
            } else {
                setLogs([]);
                setError(
                    response?.message || "Could not load audit logs."
                );
            }
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    err?.message ||
                    "Unable to load audit logs. Check your connection and permissions."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadLogs();
    }, [loadLogs]);

    const filteredLogs = useMemo(() => {
        const query = search.trim().toLowerCase();

        return logs.filter((log) => {
            const matchesOutcome =
                outcome === "ALL" || log.outcome === outcome;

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

            return (
                matchesOutcome &&
                (!query || searchableText.includes(query))
            );
        });
    }, [logs, search, outcome]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredLogs.length / PAGE_SIZE)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedLogs = useMemo(() => {
        const startIndex = (safePage - 1) * PAGE_SIZE;

        return filteredLogs.slice(startIndex, startIndex + PAGE_SIZE);
    }, [filteredLogs, safePage]);

    const statistics = useMemo(() => {
        const successful = logs.filter(
            (log) => log.outcome === "SUCCESS"
        ).length;

        const failed = logs.filter(
            (log) => log.outcome === "FAILURE"
        ).length;

        return {
            total: logs.length,
            successful,
            failed,
        };
    }, [logs]);

    useEffect(() => {
        setCurrentPage(1);
    }, [search, outcome]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const formatDate = (value) => {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return String(value);
        }

        return date.toLocaleString();
    };

    const displayValue = (value) => {
        if (value === null || value === undefined || value === "") {
            return "—";
        }

        return String(value);
    };

    const handleRefresh = () => {
        if (!loading) {
            loadLogs();
        }
    };

    return (
        <main className="admin-audit-page">
            <header className="admin-audit-header">
                <div>
                    <div className="admin-audit-title">
                        <ShieldCheck size={26} />
                        <h1>Audit Logs</h1>
                    </div>

                    <p>
                        Review recent activity and security events on the
                        RentFlow admin platform.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-audit-refresh"
                    onClick={handleRefresh}
                    disabled={loading}
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "admin-audit-spinning" : ""}
                    />
                    {loading ? "Loading..." : "Refresh"}
                </button>
            </header>

            <section
                className="admin-audit-stats"
                aria-label="Audit log statistics"
            >
                <article className="admin-audit-stat-card">
                    <div className="admin-audit-stat-icon">
                        <Activity size={21} />
                    </div>
                    <div>
                        <p>Total Records</p>
                        <h2>{statistics.total}</h2>
                    </div>
                </article>

                <article className="admin-audit-stat-card">
                    <div className="admin-audit-stat-icon success">
                        <CheckCircle2 size={21} />
                    </div>
                    <div>
                        <p>Successful Actions</p>
                        <h2>{statistics.successful}</h2>
                    </div>
                </article>

                <article className="admin-audit-stat-card">
                    <div className="admin-audit-stat-icon failure">
                        <XCircle size={21} />
                    </div>
                    <div>
                        <p>Failed Actions</p>
                        <h2>{statistics.failed}</h2>
                    </div>
                </article>
            </section>

            <section className="admin-audit-toolbar">
                <label className="admin-audit-search">
                    <Search size={17} />

                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search user, action, endpoint..."
                        aria-label="Search audit logs"
                    />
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
            </section>

            {error && (
                <div className="admin-audit-error" role="alert">
                    <AlertCircle size={19} />

                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={loading}
                    >
                        Try again
                    </button>
                </div>
            )}

            <section className="admin-audit-table-wrap">
                {loading ? (
                    <div className="admin-audit-empty" role="status">
                        <RefreshCw size={22} />
                        <p>Loading audit logs...</p>
                    </div>
                ) : filteredLogs.length === 0 ? (
                    <div className="admin-audit-empty">
                        <ShieldCheck size={30} />
                        <p>
                            {logs.length === 0
                                ? "No audit logs available yet."
                                : "No audit logs match your search or filter."}
                        </p>

                        {(search || outcome !== "ALL") && (
                            <button
                                type="button"
                                className="admin-audit-refresh"
                                onClick={() => {
                                    setSearch("");
                                    setOutcome("ALL");
                                    setCurrentPage(1);
                                }}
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
                                    <th>Date &amp; Time</th>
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
                                            {formatDate(log.createdAt)}
                                        </td>

                                        <td>
                                            <strong>
                                                {displayValue(log.actorEmail)}
                                            </strong>
                                            <small>
                                                {displayValue(log.actorRole)}
                                            </small>
                                        </td>

                                        <td>
                                            {displayValue(log.action)}
                                        </td>

                                        <td>
                                            <span className="admin-audit-method">
                                                {displayValue(log.httpMethod)}
                                            </span>

                                            <small className="admin-audit-endpoint">
                                                {displayValue(log.endpoint)}
                                            </small>
                                        </td>

                                        <td>
                                            <span
                                                className={`admin-audit-status ${
                                                    log.outcome === "SUCCESS"
                                                        ? "success"
                                                        : log.outcome === "FAILURE"
                                                          ? "failure"
                                                          : ""
                                                }`}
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
            </section>

            {!loading && filteredLogs.length > 0 && (
                <footer className="admin-audit-footer">
                    <span>
                        Showing{" "}
                        {(safePage - 1) * PAGE_SIZE + 1}–
                        {Math.min(
                            safePage * PAGE_SIZE,
                            filteredLogs.length
                        )}{" "}
                        of {filteredLogs.length} matching records
                        {filteredLogs.length !== logs.length &&
                            ` (${logs.length} total loaded)`}
                    </span>

                    <div className="admin-audit-pagination">
                        <button
                            type="button"
                            className="admin-audit-page-button"
                            onClick={() =>
                                setCurrentPage((page) => Math.max(1, page - 1))
                            }
                            disabled={safePage === 1}
                            aria-label="Previous page"
                        >
                            <ChevronLeft size={17} />
                        </button>

                        <span>
                            Page {safePage} of {totalPages}
                        </span>

                        <button
                            type="button"
                            className="admin-audit-page-button"
                            onClick={() =>
                                setCurrentPage((page) =>
                                    Math.min(totalPages, page + 1)
                                )
                            }
                            disabled={safePage === totalPages}
                            aria-label="Next page"
                        >
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </footer>
            )}

            <p className="admin-audit-limit-note">
                Displays up to 500 records returned by the audit log API.
            </p>
        </main>
    );
}

export default AdminAuditLogs;
