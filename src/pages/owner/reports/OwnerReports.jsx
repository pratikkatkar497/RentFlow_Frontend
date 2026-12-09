import { useCallback, useEffect, useState } from "react";
import { getOwnerReport } from "../../../services/ownerReportService";
import "./OwnerReports.css";

const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const getCurrentMonthRange = () => {
    const now = new Date();

    return {
        startDate: formatDate(new Date(now.getFullYear(), now.getMonth(), 1)),
        endDate: formatDate(now),
    };
};

const numberValue = (value) => Number(value) || 0;

const formatNumber = (value) =>
    new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 2,
    }).format(numberValue(value));

const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(numberValue(value));

const formatDisplayDate = (value) => {
    if (!value) return "—";

    const date = new Date(`${value}T00:00:00`);

    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
          });
};

const downloadCsv = (report) => {
    const rows = [
        ["RentFlow Owner Report"],
        ["Report start date", report.startDate],
        ["Report end date", report.endDate],
        [],
        ["Category", "Metric", "Value"],
        ["Properties", "Total properties", report.totalProperties],
        ["Units", "Total units", report.totalUnits],
        ["Units", "Occupied units", report.occupiedUnits],
        ["Units", "Vacant units", report.vacantUnits],
        ["Units", "Maintenance units", report.maintenanceUnits],
        ["Units", "Inactive units", report.inactiveUnits],
        ["Occupancy", "Occupancy rate (%)", report.occupancyRate],
        ["Tenants", "Total tenants", report.totalTenants],
        ["Leases", "Active leases", report.activeLeases],
        ["Leases", "Expired leases", report.expiredLeases],
        ["Leases", "Terminated leases", report.terminatedLeases],
        ["Leases", "Upcoming expirations", report.upcomingExpirations],
        ["Income", "Monthly rent (INR)", report.monthlyRent],
        [],
        ["Rent collection", "Paid (INR)", report.rentPaidAmount],
        ["Rent collection", "Pending (INR)", report.rentPendingAmount],
        ["Rent collection", "Overdue (INR)", report.rentOverdueAmount],
        [],
        ["Security deposits", "Paid (INR)", report.securityDepositPaidAmount],
        ["Security deposits", "Pending (INR)", report.securityDepositPendingAmount],
        ["Security deposits", "Overdue (INR)", report.securityDepositOverdueAmount],
        [],
        ["Maintenance collections", "Paid (INR)", report.maintenancePaidAmount],
        ["Maintenance collections", "Pending (INR)", report.maintenancePendingAmount],
        ["Maintenance collections", "Overdue (INR)", report.maintenanceOverdueAmount],
    ];

    const escapeCsv = (value) => {
        const text = String(value ?? "");
        return `"${text.replace(/"/g, '""')}"`;
    };

    const csv =
        "\uFEFF" +
        rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `rentflow-owner-report-${report.startDate}-to-${report.endDate}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const MetricCard = ({ label, value, caption, icon, tone = "blue" }) => (
    <article className={`report-metric report-metric--${tone}`}>
        <div className="report-metric__heading">
            <span>{label}</span>
            <span className="report-metric__icon" aria-hidden="true">
                {icon}
            </span>
        </div>

        <strong className="report-metric__value">{value}</strong>

        {caption && <p className="report-metric__caption">{caption}</p>}
    </article>
);

const SectionHeading = ({ eyebrow, title, description }) => (
    <div className="report-section-heading">
        {eyebrow && <span>{eyebrow}</span>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
    </div>
);

const LegendItem = ({ color, label, value, suffix = "" }) => (
    <div className="report-legend-item">
        <span className="report-legend-item__label">
            <i style={{ background: color }} />
            {label}
        </span>

        <strong>
            {formatNumber(value)}
            {suffix}
        </strong>
    </div>
);

const DonutChart = ({ segments, total, centerLabel, centerValue }) => {
    let current = 0;

    const gradient = segments.map((segment) => {
        const start = current;
        current += total > 0 ? (numberValue(segment.value) / total) * 100 : 0;

        return `${segment.color} ${start}% ${current}%`;
    });

    return (
        <div className="report-donut-wrap">
            <div
                className="report-donut"
                role="img"
                aria-label={segments
                    .map(
                        (segment) =>
                            `${segment.label}: ${formatNumber(segment.value)}`
                    )
                    .join(", ")}
                style={{
                    background:
                        total > 0
                            ? `conic-gradient(${gradient.join(", ")})`
                            : "#e9edf4",
                }}
            >
                <div className="report-donut__center">
                    <strong>{centerValue}</strong>
                    <span>{centerLabel}</span>
                </div>
            </div>
        </div>
    );
};

const HorizontalBarChart = ({ items, valueFormatter = formatNumber }) => {
    const max = Math.max(
        ...items.map((item) => numberValue(item.value)),
        0
    );

    return (
        <div className="report-bars">
            {items.map((item) => (
                <div className="report-bar-row" key={item.label}>
                    <div className="report-bar-row__top">
                        <span>{item.label}</span>
                        <strong>{valueFormatter(item.value)}</strong>
                    </div>

                    <div className="report-bar-track">
                        <div
                            className="report-bar-fill"
                            style={{
                                width:
                                    max > 0
                                        ? `${(numberValue(item.value) / max) * 100}%`
                                        : "0%",
                                background: item.color,
                            }}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
};

const OwnerReports = () => {
    const [draftRange, setDraftRange] = useState(getCurrentMonthRange);
    const [appliedRange, setAppliedRange] = useState(getCurrentMonthRange);
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadReport = useCallback(async () => {
        setLoading(true);
        setError("");
        setReport(null);

        try {
            const response = await getOwnerReport(
                appliedRange.startDate,
                appliedRange.endDate
            );

            if (!response?.success || !response?.data) {
                setError(response?.message || "Unable to load your report.");
                return;
            }

            setReport(response.data);
        } catch (err) {
            console.error("Owner reports error:", err);

            const status = err.response?.status;

            if (status === 401) {
                setError("Your session has expired. Please log in again.");
            } else if (status === 403) {
                setError("You don't have permission to access these reports.");
            } else {
                setError(
                    err.response?.data?.message ||
                        "Unable to load reports. Please try again."
                );
            }
        } finally {
            setLoading(false);
        }
    }, [appliedRange]);

    useEffect(() => {
        loadReport();
    }, [loadReport]);

    const updateDate = (field, value) => {
        setDraftRange((current) => ({
            ...current,
            [field]: value,
        }));
    };

    const applyFilters = (event) => {
        event.preventDefault();

        if (!draftRange.startDate || !draftRange.endDate) {
            setError("Please select both report dates.");
            return;
        }

        if (draftRange.startDate > draftRange.endDate) {
            setError("Start date cannot be after end date.");
            return;
        }

        setError("");
        setAppliedRange({ ...draftRange });
    };

    const printReport = () => window.print();

    if (loading && !report) {
        return (
            <main className="owner-reports-page">
                <div className="report-state" role="status">
                    <span className="report-spinner" />
                    <h2>Preparing your report</h2>
                    <p>Loading your property and payment analytics…</p>
                </div>
            </main>
        );
    }

    const occupancyRate = Math.min(
        100,
        Math.max(0, numberValue(report?.occupancyRate))
    );

    const unitTotal =
        numberValue(report?.occupiedUnits) +
        numberValue(report?.vacantUnits) +
        numberValue(report?.maintenanceUnits) +
        numberValue(report?.inactiveUnits);

    const leaseTotal =
        numberValue(report?.activeLeases) +
        numberValue(report?.expiredLeases) +
        numberValue(report?.terminatedLeases);

    // Rent payment totals
    const rentPaid = numberValue(report?.rentPaidAmount);
    const rentPending = numberValue(report?.rentPendingAmount);
    const rentOverdue = numberValue(report?.rentOverdueAmount);

    // Security deposit totals
    const depositPaid = numberValue(report?.securityDepositPaidAmount);
    const depositPending = numberValue(report?.securityDepositPendingAmount);
    const depositOverdue = numberValue(report?.securityDepositOverdueAmount);

    // Maintenance payment totals
    const maintenancePaid = numberValue(report?.maintenancePaidAmount);
    const maintenancePending = numberValue(report?.maintenancePendingAmount);
    const maintenanceOverdue = numberValue(report?.maintenanceOverdueAmount);

    const financialSections = [
        {
            key: "rent",
            title: "Rent collection",
            description:
                "Rental payments only. Security deposits are excluded.",
            items: [
                { label: "Paid", value: rentPaid, color: "#268566" },
                { label: "Pending", value: rentPending, color: "#e3a33c" },
                { label: "Overdue", value: rentOverdue, color: "#dc626a" },
            ],
        },
        {
            key: "deposit",
            title: "Security deposits",
            description:
                "Security deposit payments recorded against leases.",
            items: [
                { label: "Paid", value: depositPaid, color: "#268566" },
                { label: "Pending", value: depositPending, color: "#e3a33c" },
                { label: "Overdue", value: depositOverdue, color: "#dc626a" },
            ],
        },
        {
            key: "maintenance",
            title: "Maintenance collections",
            description: "Maintenance-related payments only.",
            items: [
                { label: "Paid", value: maintenancePaid, color: "#268566" },
                { label: "Pending", value: maintenancePending, color: "#e3a33c" },
                { label: "Overdue", value: maintenanceOverdue, color: "#dc626a" },
            ],
        },
    ];

    const unitSegments = [
        { label: "Occupied", value: report?.occupiedUnits, color: "#268566" },
        { label: "Vacant", value: report?.vacantUnits, color: "#5572d8" },
        {
            label: "Maintenance",
            value: report?.maintenanceUnits,
            color: "#e3a33c",
        },
        { label: "Inactive", value: report?.inactiveUnits, color: "#9aa4b5" },
    ];

    const leaseSegments = [
        { label: "Active", value: report?.activeLeases, color: "#268566" },
        { label: "Expired", value: report?.expiredLeases, color: "#e3a33c" },
        {
            label: "Terminated",
            value: report?.terminatedLeases,
            color: "#dc626a",
        },
    ];

    return (
        <main className="owner-reports-page">
            <header className="reports-hero">
                <div>
                    <div className="reports-eyebrow">
                        <span />
                        RENTFLOW ANALYTICS
                    </div>

                    <h1>Owner Reports</h1>

                    <p>
                        Portfolio performance, lease activity, and rental
                        collections — all in one report.
                    </p>
                </div>

                <div className="report-actions no-print">
                    <button
                        type="button"
                        className="report-button report-button--secondary"
                        onClick={() => downloadCsv(report)}
                        disabled={!report || loading}
                    >
                        <span aria-hidden="true">⇩</span> Download CSV
                    </button>

                    <button
                        type="button"
                        className="report-button report-button--primary"
                        onClick={printReport}
                        disabled={!report || loading}
                    >
                        <span aria-hidden="true">▤</span> Export PDF
                    </button>
                </div>
            </header>

            <form
                className="report-filter-panel no-print"
                onSubmit={applyFilters}
            >
                <div>
                    <h2>Reporting period</h2>
                    <p>Select the dates used to calculate payment totals.</p>
                </div>

                <div className="report-filter-controls">
                    <label>
                        <span>From</span>
                        <input
                            type="date"
                            value={draftRange.startDate}
                            max={draftRange.endDate || formatDate(new Date())}
                            onChange={(event) =>
                                updateDate("startDate", event.target.value)
                            }
                            required
                        />
                    </label>

                    <label>
                        <span>To</span>
                        <input
                            type="date"
                            value={draftRange.endDate}
                            min={draftRange.startDate}
                            max={formatDate(new Date())}
                            onChange={(event) =>
                                updateDate("endDate", event.target.value)
                            }
                            required
                        />
                    </label>

                    <button
                        type="submit"
                        className="report-button report-button--primary"
                        disabled={loading}
                    >
                        Apply filters
                    </button>
                </div>
            </form>

            {error && (
                <div className="report-alert no-print" role="alert">
                    <div>
                        <strong>Unable to load report</strong>
                        <p>{error}</p>
                    </div>

                    <button
                        type="button"
                        className="report-button report-button--secondary"
                        onClick={loadReport}
                        disabled={loading}
                    >
                        Retry
                    </button>
                </div>
            )}

            {loading && report && (
                <p className="report-refreshing no-print" role="status">
                    Refreshing report…
                </p>
            )}

            {report && !error && (
                <div className="reports-content">
                    <div className="report-meta">
                        <div>
                            <span>REPORTING PERIOD</span>
                            <strong>
                                {formatDisplayDate(report.startDate)} —{" "}
                                {formatDisplayDate(report.endDate)}
                            </strong>
                        </div>

                        <div className="report-meta__generated">
                            <span>GENERATED</span>
                            <strong>
                                {formatDisplayDate(formatDate(new Date()))}
                            </strong>
                        </div>
                    </div>

                    <SectionHeading
                        eyebrow="AT A GLANCE"
                        title="Portfolio overview"
                        description="A snapshot of your current property portfolio."
                    />

                    <div className="report-metric-grid">
                        <MetricCard
                            label="Total properties"
                            value={formatNumber(report.totalProperties)}
                            icon="⌂"
                            tone="blue"
                        />

                        <MetricCard
                            label="Total units"
                            value={formatNumber(report.totalUnits)}
                            icon="▦"
                            tone="violet"
                        />

                        <MetricCard
                            label="Occupancy rate"
                            value={`${occupancyRate.toFixed(1)}%`}
                            caption={`${formatNumber(
                                report.occupiedUnits
                            )} of ${formatNumber(report.totalUnits)} units occupied`}
                            icon="%"
                            tone="green"
                        />

                        <MetricCard
                            label="Monthly rent"
                            value={formatCurrency(report.monthlyRent)}
                            caption="Combined rent from active leases"
                            icon="₹"
                            tone="blue"
                        />
                    </div>

                    <SectionHeading
                        eyebrow="PROPERTY & TENANCY"
                        title="Portfolio analytics"
                        description="Understand how your units and leases are distributed."
                    />

                    <div className="report-chart-grid">
                        <section className="report-panel">
                            <div className="report-panel__heading">
                                <div>
                                    <h3>Unit occupancy</h3>
                                    <p>Distribution by current unit status</p>
                                </div>

                                <span className="report-panel__badge">
                                    {formatNumber(unitTotal)} units
                                </span>
                            </div>

                            <div className="report-donut-layout">
                                <DonutChart
                                    segments={unitSegments}
                                    total={unitTotal}
                                    centerLabel="Total units"
                                    centerValue={formatNumber(report.totalUnits)}
                                />

                                <div className="report-legend">
                                    {unitSegments.map((segment) => (
                                        <LegendItem
                                            key={segment.label}
                                            {...segment}
                                        />
                                    ))}
                                </div>
                            </div>
                        </section>

                        <section className="report-panel">
                            <div className="report-panel__heading">
                                <div>
                                    <h3>Lease status</h3>
                                    <p>Lease records by current status</p>
                                </div>

                                <span className="report-panel__badge">
                                    {formatNumber(leaseTotal)} leases
                                </span>
                            </div>

                            <div className="report-donut-layout">
                                <DonutChart
                                    segments={leaseSegments}
                                    total={leaseTotal}
                                    centerLabel="Total leases"
                                    centerValue={formatNumber(leaseTotal)}
                                />

                                <div className="report-legend">
                                    {leaseSegments.map((segment) => (
                                        <LegendItem
                                            key={segment.label}
                                            {...segment}
                                        />
                                    ))}

                                    <div className="report-legend-item">
                                        <span className="report-legend-item__label">
                                            <i
                                                style={{
                                                    background: "#5572d8",
                                                }}
                                            />
                                            Expiring in 30 days
                                        </span>

                                        <strong>
                                            {formatNumber(
                                                report.upcomingExpirations
                                            )}
                                        </strong>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>

                    <SectionHeading
                        eyebrow="PAYMENT COLLECTIONS"
                        title="Financial summary"
                        description="Rent, security deposits, and maintenance payments are shown separately for the selected reporting period."
                    />

                    <div className="report-payment-type-grid">
                        {financialSections.map((section) => {
                            const total = section.items.reduce(
                                (sum, item) => sum + item.value,
                                0
                            );

                            return (
                                <section
                                    className="report-panel report-payment-type-card"
                                    key={section.key}
                                >
                                    <div className="report-panel__heading">
                                        <div>
                                            <h3>{section.title}</h3>
                                            <p>{section.description}</p>
                                        </div>

                                        <span className="report-panel__badge">
                                            {formatCurrency(total)}
                                        </span>
                                    </div>

                                    <div className="report-payment-type-metrics">
                                        {section.items.map((item) => (
                                            <div
                                                className="report-payment-type-metric"
                                                key={item.label}
                                            >
                                                <span>{item.label}</span>

                                                <strong
                                                    className={`payment-value payment-value--${item.label.toLowerCase()}`}
                                                >
                                                    {formatCurrency(item.value)}
                                                </strong>
                                            </div>
                                        ))}
                                    </div>

                                    <HorizontalBarChart
                                        items={section.items}
                                        valueFormatter={formatCurrency}
                                    />
                                </section>
                            );
                        })}
                    </div>

                    <p className="report-financial-note">
                        Paid payments are included according to their payment
                        date. Pending and overdue payments are included
                        according to their due date. Each payment is classified
                        by its payment type.
                    </p>

                    <SectionHeading
                        eyebrow="DETAILED COUNTS"
                        title="Operational summary"
                        description="Key property, tenant, and lease metrics for your records."
                    />

                    <section className="report-panel report-table-panel">
                        <table className="report-table">
                            <thead>
                                <tr>
                                    <th>Category</th>
                                    <th>Metric</th>
                                    <th className="report-table__number">
                                        Value
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                <tr>
                                    <td>Units</td>
                                    <td>Vacant units</td>
                                    <td className="report-table__number">
                                        {formatNumber(report.vacantUnits)}
                                    </td>
                                </tr>

                                <tr>
                                    <td>Units</td>
                                    <td>Maintenance units</td>
                                    <td className="report-table__number">
                                        {formatNumber(report.maintenanceUnits)}
                                    </td>
                                </tr>

                                <tr>
                                    <td>Units</td>
                                    <td>Inactive units</td>
                                    <td className="report-table__number">
                                        {formatNumber(report.inactiveUnits)}
                                    </td>
                                </tr>

                                <tr>
                                    <td>Tenants</td>
                                    <td>Total tenants</td>
                                    <td className="report-table__number">
                                        {formatNumber(report.totalTenants)}
                                    </td>
                                </tr>

                                <tr>
                                    <td>Leases</td>
                                    <td>Active leases</td>
                                    <td className="report-table__number">
                                        {formatNumber(report.activeLeases)}
                                    </td>
                                </tr>

                                <tr>
                                    <td>Leases</td>
                                    <td>Expired leases</td>
                                    <td className="report-table__number">
                                        {formatNumber(report.expiredLeases)}
                                    </td>
                                </tr>

                                <tr>
                                    <td>Leases</td>
                                    <td>Terminated leases</td>
                                    <td className="report-table__number">
                                        {formatNumber(report.terminatedLeases)}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </section>

                    <footer className="report-footer">
                        <span>RentFlow · Owner Analytics Report</span>
                        <span>
                            Period: {report.startDate} to {report.endDate}
                        </span>
                    </footer>
                </div>
            )}
        </main>
    );
};

export default OwnerReports;