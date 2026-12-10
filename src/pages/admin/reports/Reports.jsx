
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    Activity,
    AlertCircle,
    ArrowDownRight,
    ArrowUpRight,
    Building2,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Download,
    Layers3,
    RefreshCw,
    ShieldAlert,
    TrendingUp,
    Users,
    XCircle,
} from "lucide-react";

import { getOrganizations } from "../../../services/adminOrganizationService";
import api from "../../../services/api";
import "./Reports.css";

const RANGE_OPTIONS = {
    "30": 30,
    "90": 90,
    "365": 365,
};

const SUBSCRIPTION_STATUSES = [
    { key: "ACTIVE", label: "Active", color: "#16a36a" },
    { key: "TRIAL", label: "Trial", color: "#3978e0" },
    { key: "EXPIRED", label: "Expired", color: "#e5a13b" },
    { key: "CANCELLED", label: "Cancelled", color: "#e05252" },
];

const ORGANIZATION_STATUSES = [
    { key: "activeOrganizations", label: "Active", color: "#16a36a" },
    { key: "suspendedOrganizations", label: "Suspended", color: "#e5a13b" },
    { key: "closedOrganizations", label: "Closed", color: "#e05252" },
];

const formatNumber = (value) =>
    Number(value || 0).toLocaleString("en-IN");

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

const formatMonth = (value) => {
    if (!value) return "";

    const [year, month] = String(value).split("-").map(Number);
    if (!year || !month) return value;

    return new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
    });
};

const toLocalDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const getDateRange = (range) => {
    const end = new Date();
    end.setHours(0, 0, 0, 0);

    const start = new Date(end);

    if (range === "all") {
        start.setFullYear(2000, 0, 1);
    } else {
        start.setDate(start.getDate() - (RANGE_OPTIONS[range] || 30) + 1);
    }

    return {
        startDate: toLocalDateString(start),
        endDate: toLocalDateString(end),
    };
};

const getList = (response) => {
    let data = response?.data ?? response;

    if (data?.success === false) {
        throw new Error(data.message || "Unable to load organizations.");
    }

    if (data?.data !== undefined) data = data.data;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.items)) return data.items;

    return [];
};

const normalizeReport = (response) => {
    let payload = response?.data ?? response;

    if (payload?.success === false) {
        throw new Error(payload.message || "Unable to load reports.");
    }

    if (payload?.data !== undefined) payload = payload.data;

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new Error("The reports API returned an invalid response.");
    }

    return {
        totalOrganizations: Number(payload.totalOrganizations || 0),
        activeOrganizations: Number(payload.activeOrganizations || 0),
        suspendedOrganizations: Number(payload.suspendedOrganizations || 0),
        closedOrganizations: Number(payload.closedOrganizations || 0),
        totalOwners: Number(payload.totalOwners || 0),
        enabledOwners: Number(payload.enabledOwners || 0),
        disabledOwners: Number(payload.disabledOwners || 0),
        totalSubscriptions: Number(payload.totalSubscriptions || 0),
        subscriptionsByStatus: payload.subscriptionsByStatus || {},
        subscriptionsByPlan: payload.subscriptionsByPlan || {},
        monthlyOrganizationRegistrations:
            Array.isArray(payload.monthlyOrganizationRegistrations)
                ? payload.monthlyOrganizationRegistrations
                : [],
        monthlyOwnerRegistrations: Array.isArray(payload.monthlyOwnerRegistrations)
            ? payload.monthlyOwnerRegistrations
            : [],
        startDate: payload.startDate,
        endDate: payload.endDate,
    };
};

const getOrganizationStatus = (organization) => {
    const status = String(organization?.status || "").toUpperCase();

    if (["ACTIVE", "SUSPENDED", "CLOSED"].includes(status)) {
        return status;
    }

    if (organization?.active === true) return "ACTIVE";
    if (organization?.active === false) return "SUSPENDED";

    return "UNKNOWN";
};

const StatCard = ({ icon: Icon, label, value, detail, tone }) => (
    <article className="report-kpi-card">
        <div className={`report-kpi-icon ${tone}`}>
            <Icon size={21} strokeWidth={2} />
        </div>
        <div className="report-kpi-main">
            <span className="report-kpi-label">{label}</span>
            <strong className="report-kpi-value">{formatNumber(value)}</strong>
            <span className="report-kpi-detail">{detail}</span>
        </div>
    </article>
);

const PanelHeader = ({ icon: Icon, title, subtitle, action }) => (
    <div className="report-panel-header">
        <div className="report-panel-title-group">
            <span className="report-panel-icon">
                <Icon size={18} />
            </span>
            <div>
                <h2>{title}</h2>
                <p>{subtitle}</p>
            </div>
        </div>
        {action}
    </div>
);

const EmptyState = ({ message }) => (
    <div className="report-empty-state">
        <Activity size={25} />
        <span>{message}</span>
    </div>
);

const GrowthChart = ({ data }) => {
    const maxValue = Math.max(
        1,
        ...data.map((item) => Math.max(item.organizations, item.owners))
    );

    if (!data.length) {
        return <EmptyState message="No registration data for this period." />;
    }

    return (
        <div className="report-growth-chart">
            <div className="report-chart-y-labels" aria-hidden="true">
                <span>{formatNumber(maxValue)}</span>
                <span>{formatNumber(Math.round(maxValue / 2))}</span>
                <span>0</span>
            </div>

            <div className="report-chart-main">
                <div className="report-chart-gridlines" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                </div>

                <div className="report-growth-columns">
                    {data.map((item) => (
                        <div className="report-growth-column" key={item.month}>
                            <div className="report-growth-bars">
                                <div
                                    className="report-growth-bar organizations"
                                    style={{
                                        height: `${(item.organizations / maxValue) * 100}%`,
                                    }}
                                    title={`${item.organizations} organizations`}
                                >
                                    {item.organizations > 0 && (
                                        <span>{item.organizations}</span>
                                    )}
                                </div>
                                <div
                                    className="report-growth-bar owners"
                                    style={{
                                        height: `${(item.owners / maxValue) * 100}%`,
                                    }}
                                    title={`${item.owners} owners`}
                                >
                                    {item.owners > 0 && <span>{item.owners}</span>}
                                </div>
                            </div>
                            <span className="report-growth-label">
                                {formatMonth(item.month)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const OrganizationStatusChart = ({ report }) => {
    const items = ORGANIZATION_STATUSES.map((item) => ({
        ...item,
        value: Number(report[item.key] || 0),
    }));

    const total = items.reduce((sum, item) => sum + item.value, 0);
    let cursor = 0;

    const gradient = total
        ? items
              .map((item) => {
                  const start = cursor;
                  cursor += (item.value / total) * 100;
                  return `${item.color} ${start}% ${cursor}%`;
              })
              .join(", ")
        : "#e9edf4 0% 100%";

    return (
        <div className="report-status-chart-layout">
            <div
                className={`report-donut ${total ? "" : "is-empty"}`}
                style={{ background: `conic-gradient(${gradient})` }}
                role="img"
                aria-label={`Organization status distribution across ${formatNumber(total)} organizations`}
            >
                <div className="report-donut-hole">
                    <strong>{formatNumber(total)}</strong>
                    <span>Organizations</span>
                </div>
            </div>

            <div className="report-chart-legend-list">
                {items.map((item) => (
                    <div className="report-legend-row" key={item.key}>
                        <span className="report-legend-name">
                            <i style={{ background: item.color }} />
                            {item.label}
                        </span>
                        <strong>{formatNumber(item.value)}</strong>
                        <small>
                            {total
                                ? `${Math.round((item.value / total) * 100)}%`
                                : "0%"}
                        </small>
                    </div>
                ))}
            </div>
        </div>
    );
};

const SubscriptionStatusChart = ({ report }) => {
    const values = report.subscriptionsByStatus || {};
    const total = Object.values(values).reduce(
        (sum, value) => sum + Number(value || 0),
        0
    );

    return (
        <div className="report-subscription-status">
            <div className="report-subscription-total">
                <div>
                    <span>Total subscriptions</span>
                    <strong>{formatNumber(report.totalSubscriptions)}</strong>
                </div>
                <span className="report-subscription-total-icon">
                    <Layers3 size={20} />
                </span>
            </div>

            <div
                className="report-stacked-track"
                role="img"
                aria-label="Subscription status distribution"
            >
                {SUBSCRIPTION_STATUSES.map((item) => {
                    const count = Number(values[item.key] || 0);
                    const percentage = total ? (count / total) * 100 : 0;

                    return (
                        <div
                            key={item.key}
                            className="report-stacked-segment"
                            style={{
                                width: `${percentage}%`,
                                background: item.color,
                            }}
                            title={`${item.label}: ${count}`}
                        />
                    );
                })}
            </div>

            <div className="report-subscription-legend">
                {SUBSCRIPTION_STATUSES.map((item) => (
                    <div className="report-subscription-legend-row" key={item.key}>
                        <span>
                            <i style={{ background: item.color }} />
                            {item.label}
                        </span>
                        <strong>{formatNumber(values[item.key] || 0)}</strong>
                    </div>
                ))}
            </div>
        </div>
    );
};

const PlanDistribution = ({ plans }) => {
    const entries = Object.entries(plans || {})
        .map(([name, count]) => [name, Number(count || 0)])
        .sort((a, b) => b[1] - a[1]);

    const total = entries.reduce((sum, [, count]) => sum + count, 0);

    if (!entries.length) {
        return <EmptyState message="No subscription plan data available." />;
    }

    return (
        <div className="report-plan-list">
            {entries.map(([name, count], index) => {
                const percentage = total
                    ? Math.round((count / total) * 100)
                    : 0;

                return (
                    <div className="report-plan-item" key={name}>
                        <div className="report-plan-heading">
                            <span className="report-plan-rank">
                                {String(index + 1).padStart(2, "0")}
                            </span>
                            <span className="report-plan-name">{name}</span>
                            <strong>{formatNumber(count)}</strong>
                        </div>
                        <div
                            className="report-plan-track"
                            role="progressbar"
                            aria-valuenow={percentage}
                            aria-valuemin="0"
                            aria-valuemax="100"
                            aria-label={`${name} subscription share`}
                        >
                            <div
                                className="report-plan-fill"
                                style={{ width: `${percentage}%` }}
                            />
                        </div>
                        <span className="report-plan-percentage">
                            {percentage}% of subscriptions
                        </span>
                    </div>
                );
            })}
        </div>
    );
};

const Reports = () => {
    const [range, setRange] = useState("30");
    const [report, setReport] = useState(null);
    const [organizations, setOrganizations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, []);

    const loadReports = useCallback(
        async (refresh = false, selectedRange = range) => {
            const requestId = ++requestIdRef.current;

            if (refresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const dates = getDateRange(selectedRange);

            try {
                const [reportResult, organizationsResult] =
                    await Promise.allSettled([
                        api.get("/admin/reports", { params: dates }),
                        getOrganizations(),
                    ]);

                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                if (reportResult.status === "rejected") {
                    throw reportResult.reason;
                }

                const normalizedReport = normalizeReport(reportResult.value);
                setReport(normalizedReport);

                if (organizationsResult.status === "fulfilled") {
                    try {
                        setOrganizations(getList(organizationsResult.value));
                    } catch {
                        setOrganizations([]);
                    }
                } else {
                    // The aggregated report remains useful if this secondary
                    // organization-list request fails.
                    setOrganizations([]);
                }
            } catch (err) {
                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                if (err?.response?.status === 401) {
                    setError("Your session has expired. Please log in again.");
                } else if (err?.response?.status === 403) {
                    setError("You do not have permission to view these reports.");
                } else {
                    setError(
                        err?.response?.data?.message ||
                            err?.message ||
                            "Unable to load platform reports."
                    );
                }
            } finally {
                if (mountedRef.current && requestId === requestIdRef.current) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        },
        [range]
    );

    useEffect(() => {
        loadReports(false, range);
    }, [range, loadReports]);

    const growthData = useMemo(() => {
        const organizationMap = new Map(
            (report?.monthlyOrganizationRegistrations || []).map((item) => [
                item.month,
                Number(item.count || 0),
            ])
        );

        const ownerMap = new Map(
            (report?.monthlyOwnerRegistrations || []).map((item) => [
                item.month,
                Number(item.count || 0),
            ])
        );

        const months = new Set([
            ...organizationMap.keys(),
            ...ownerMap.keys(),
        ]);

        return [...months]
            .filter(Boolean)
            .sort()
            .map((month) => ({
                month,
                organizations: organizationMap.get(month) || 0,
                owners: ownerMap.get(month) || 0,
            }));
    }, [report]);

    const recentOrganizations = useMemo(() => {
        const start = report?.startDate
            ? new Date(`${report.startDate}T00:00:00`)
            : null;
        const end = report?.endDate
            ? new Date(`${report.endDate}T23:59:59.999`)
            : null;

        return organizations
            .filter((organization) => {
                if (!organization?.createdAt) return false;

                const date = new Date(organization.createdAt);
                if (Number.isNaN(date.getTime())) return false;

                return (!start || date >= start) && (!end || date <= end);
            })
            .sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime()
            )
            .slice(0, 8);
    }, [organizations, report]);

    const planCount = Object.keys(report?.subscriptionsByPlan || {}).length;
    const activeSubscriptions = Number(
        report?.subscriptionsByStatus?.ACTIVE || 0
    );
    const subscriptionHealth = report?.totalSubscriptions
        ? Math.round(
              (activeSubscriptions / report.totalSubscriptions) * 100
          )
        : 0;

    const exportCsv = () => {
        if (!report) return;

        const rows = [
            ["RentFlow Super Admin Report"],
            ["Start date", report.startDate || ""],
            ["End date", report.endDate || ""],
            [],
            ["Platform KPI", "Value"],
            ["Total organizations", report.totalOrganizations],
            ["Active organizations", report.activeOrganizations],
            ["Suspended organizations", report.suspendedOrganizations],
            ["Closed organizations", report.closedOrganizations],
            ["Total owners", report.totalOwners],
            ["Enabled owners", report.enabledOwners],
            ["Disabled owners", report.disabledOwners],
            ["Total subscriptions", report.totalSubscriptions],
            ["Active subscriptions", activeSubscriptions],
            [],
            ["Subscription status", "Count"],
            ...SUBSCRIPTION_STATUSES.map((item) => [
                item.label,
                report.subscriptionsByStatus[item.key] || 0,
            ]),
            [],
            ["Subscription plan", "Subscriptions"],
            ...Object.entries(report.subscriptionsByPlan),
            [],
            ["Monthly registrations", "Organizations", "Owners"],
            ...growthData.map((item) => [
                item.month,
                item.organizations,
                item.owners,
            ]),
            [],
            ["Recent organization registrations"],
            ["Organization", "Status", "Registered"],
            ...recentOrganizations.map((item) => [
                item.name || "Unnamed organization",
                getOrganizationStatus(item),
                formatDate(item.createdAt),
            ]),
        ];

        const csvValue = (value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`;

        const csv = rows
            .map((row) => row.map(csvValue).join(","))
            .join("\r\n");

        const blob = new Blob(["\uFEFF", csv], {
            type: "text/csv;charset=utf-8;",
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `rentflow-report-${report.startDate || "all"}-to-${report.endDate || "today"}.csv`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        // Revoke after the browser has had a chance to start the download.
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    if (loading && !report) {
        return (
            <main className="reports-page">
                <div className="report-loading-screen">
                    <span className="report-loading-icon">
                        <RefreshCw size={25} className="report-spin" />
                    </span>
                    <h2>Preparing your reports</h2>
                    <p>Gathering platform metrics and registration insights…</p>
                </div>
            </main>
        );
    }

    if (error && !report) {
        return (
            <main className="reports-page">
                <div className="report-error-card">
                    <span><AlertCircle size={24} /></span>
                    <h2>Reports couldn’t be loaded</h2>
                    <p>{error}</p>
                    <button
                        type="button"
                        className="report-button primary"
                        onClick={() => loadReports(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw size={16} /> Try again
                    </button>
                </div>
            </main>
        );
    }

    if (!report) return null;

    return (
        <main className="reports-page">
            <header className="report-page-header">
                <div className="report-heading-copy">
                    <div className="report-eyebrow">
                        <span className="report-live-dot" />
                        SUPER ADMIN / ANALYTICS
                    </div>
                    <h1>Platform reports</h1>
                    <p>
                        A clear view of registrations, organization health,
                        subscriptions, and platform growth.
                    </p>
                </div>

                <div className="report-toolbar">
                    <label className="report-date-select">
                        <CalendarDays size={17} />
                        <select
                            aria-label="Reporting date range"
                            value={range}
                            onChange={(event) => setRange(event.target.value)}
                        >
                            <option value="30">Last 30 days</option>
                            <option value="90">Last 90 days</option>
                            <option value="365">Last 12 months</option>
                            <option value="all">All time</option>
                        </select>
                    </label>

                    <button
                        type="button"
                        className="report-button secondary"
                        onClick={() => loadReports(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "report-spin" : ""}
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="report-button primary"
                        onClick={exportCsv}
                    >
                        <Download size={16} />
                        Export CSV
                    </button>
                </div>
            </header>

            {error && (
                <div className="report-inline-error" role="alert">
                    <AlertCircle size={17} />
                    <span>{error} Showing the last successfully loaded report.</span>
                    <button type="button" onClick={() => loadReports(true)}>
                        Retry
                    </button>
                </div>
            )}

            <div className="report-period-strip">
                <CalendarDays size={15} />
                <span>Reporting period</span>
                <strong>
                    {formatDate(report.startDate)} – {formatDate(report.endDate)}
                </strong>
                <span className="report-period-separator">·</span>
                <span>Based on server-side report metrics</span>
            </div>

            <section className="report-kpi-grid">
                <StatCard
                    icon={Building2}
                    label="Organizations"
                    value={report.totalOrganizations}
                    detail="Registered in this period"
                    tone="blue"
                />
                <StatCard
                    icon={Users}
                    label="Owners"
                    value={report.totalOwners}
                    detail="Owner registrations"
                    tone="purple"
                />
                <StatCard
                    icon={CheckCircle2}
                    label="Active subscriptions"
                    value={activeSubscriptions}
                    detail={`${subscriptionHealth}% of all subscriptions`}
                    tone="green"
                />
                <StatCard
                    icon={Layers3}
                    label="Plans represented"
                    value={planCount}
                    detail={`${formatNumber(report.totalSubscriptions)} total subscriptions`}
                    tone="orange"
                />
            </section>

            <section className="report-insight-grid">
                <article className="report-panel report-growth-panel">
                    <PanelHeader
                        icon={TrendingUp}
                        title="Registration growth"
                        subtitle="New organizations and owners by month"
                        action={<span className="report-panel-tag">MONTHLY</span>}
                    />

                    <div className="report-chart-legend-inline">
                        <span><i className="organizations" /> Organizations</span>
                        <span><i className="owners" /> Owners</span>
                    </div>

                    <GrowthChart data={growthData} />

                    <div className="report-chart-footnote">
                        <Clock3 size={14} />
                        <span>Monthly totals returned by the reporting API.</span>
                    </div>
                </article>

                <article className="report-panel">
                    <PanelHeader
                        icon={Building2}
                        title="Organization health"
                        subtitle="Status distribution for organizations in the report"
                    />
                    <OrganizationStatusChart report={report} />

                    <div className="report-health-summary">
                        <span><CheckCircle2 size={15} /> Enabled owners</span>
                        <strong>{formatNumber(report.enabledOwners)}</strong>
                        <span><XCircle size={15} /> Disabled owners</span>
                        <strong>{formatNumber(report.disabledOwners)}</strong>
                    </div>
                </article>

                <article className="report-panel">
                    <PanelHeader
                        icon={Activity}
                        title="Subscription health"
                        subtitle="Subscriptions grouped by lifecycle status"
                    />
                    <SubscriptionStatusChart report={report} />
                </article>

                <article className="report-panel">
                    <PanelHeader
                        icon={Layers3}
                        title="Plan distribution"
                        subtitle="Subscriptions grouped by plan"
                    />
                    <PlanDistribution plans={report.subscriptionsByPlan} />
                </article>
            </section>

            <section className="report-panel report-table-panel">
                <PanelHeader
                    icon={Building2}
                    title="Recent organization registrations"
                    subtitle="Latest organizations created during the selected reporting period"
                    action={
                        <span className="report-record-count">
                            {formatNumber(recentOrganizations.length)} shown
                        </span>
                    }
                />

                {recentOrganizations.length === 0 ? (
                    <EmptyState message="No organization records are available for this period." />
                ) : (
                    <div className="report-table-scroll">
                        <table className="report-table">
                            <thead>
                                <tr>
                                    <th>Organization</th>
                                    <th>Slug</th>
                                    <th>Status</th>
                                    <th>Registration date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentOrganizations.map((organization) => {
                                    const status = getOrganizationStatus(organization);

                                    return (
                                        <tr key={organization.id}>
                                            <td>
                                                <span className="report-org-avatar">
                                                    {(organization.name || "O")
                                                        .trim()
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </span>
                                                <strong>
                                                    {organization.name || "Unnamed organization"}
                                                </strong>
                                            </td>
                                            <td className="report-muted-cell">
                                                {organization.slug || "—"}
                                            </td>
                                            <td>
                                                <span
                                                    className={`report-status-pill ${status.toLowerCase()}`}
                                                >
                                                    <i />
                                                    {status}
                                                </span>
                                            </td>
                                            <td>{formatDate(organization.createdAt)}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            <footer className="report-page-footer">
                <span><ShieldAlert size={14} /> Super Admin analytics</span>
                <span>
                    <span className="report-live-dot" />
                    {refreshing ? "Refreshing report data…" : "Report data loaded successfully"}
                </span>
            </footer>
        </main>
    );
};

export default Reports;
