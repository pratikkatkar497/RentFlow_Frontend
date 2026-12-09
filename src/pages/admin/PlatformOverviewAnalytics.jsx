
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    IndianRupee,
    RefreshCw,
    TrendingUp,
    Building2,
    Wallet,
    CalendarDays,
} from "lucide-react";

import { getPlatformOverviewAnalytics } from "../../services/adminService";
import "./PlatformOverviewAnalytics.css";

const formatNumber = (value) => {
    const number = Number(value || 0);

    return Number.isFinite(number)
        ? number.toLocaleString("en-IN")
        : "0";
};

const formatCurrency = (value) => {
    const number = Number(value || 0);

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number.isFinite(number) ? number : 0);
};

const getRevenueCoordinates = (items) => {
    const values = items.map((item) => Number(item.amount || 0));
    const maximum = Math.max(...values, 1);

    return values.map((value, index) => ({
        x: items.length <= 1
            ? 360
            : 40 + (index * 640) / (items.length - 1),
        y: 205 - (value / maximum) * 165,
        value,
        label: items[index].label,
    }));
};

const RevenueChart = ({ items }) => {
    const points = getRevenueCoordinates(items);

    const line = points
        .map((point) => `${point.x},${point.y}`)
        .join(" ");

    const area = points.length
        ? `40,205 ${line} 680,205`
        : "";

    const hasRevenue = items.some(
        (item) => Number(item.amount || 0) > 0
    );

    return (
        <div className="platform-chart-container">
            {!hasRevenue ? (
                <div className="platform-chart-empty">
                    No subscription revenue recorded in this period.
                </div>
            ) : (
                <>
                    <svg
                        className="platform-revenue-chart"
                        viewBox="0 0 720 250"
                        role="img"
                        aria-label="Monthly subscription revenue trend"
                    >
                        {[40, 95, 150, 205].map((y) => (
                            <line
                                key={y}
                                x1="40"
                                y1={y}
                                x2="680"
                                y2={y}
                                className="platform-chart-grid-line"
                            />
                        ))}

                        <polygon
                            points={area}
                            className="platform-chart-area"
                        />

                        <polyline
                            points={line}
                            className="platform-chart-line"
                        />

                        {points.map((point, index) => (
                            <circle
                                key={`${point.label}-${index}`}
                                cx={point.x}
                                cy={point.y}
                                r="4"
                                className="platform-chart-point"
                            >
                                <title>
                                    {point.label}: {formatCurrency(point.value)}
                                </title>
                            </circle>
                        ))}
                    </svg>

                    <div className="platform-chart-labels">
                        {items.map((item) => (
                            <span key={item.period}>
                                {item.label}
                            </span>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

const OrganizationGrowthChart = ({ items }) => {
    const maximum = Math.max(
        ...items.map((item) => Number(item.newOrganizations || 0)),
        1
    );

    const hasGrowth = items.some(
        (item) => Number(item.newOrganizations || 0) > 0
    );

    if (!hasGrowth) {
        return (
            <div className="platform-chart-empty">
                No new organizations registered in this period.
            </div>
        );
    }

    return (
        <div className="platform-growth-chart">
            {items.map((item) => {
                const value = Number(item.newOrganizations || 0);
                const height = (value / maximum) * 100;

                return (
                    <div
                        className="platform-growth-column"
                        key={item.period}
                        title={`${item.label}: ${value} new organizations`}
                    >
                        <strong>{value}</strong>

                        <div className="platform-growth-bar-area">
                            <div
                                className="platform-growth-bar"
                                style={{
                                    height: `${Math.max(height, value > 0 ? 5 : 0)}%`,
                                }}
                            />
                        </div>

                        <span>{item.label}</span>
                    </div>
                );
            })}
        </div>
    );
};

const AnalyticsCard = ({
    icon,
    label,
    value,
    description,
    className = "",
}) => (
    <div className="platform-analytics-card">
        <div className={`platform-analytics-icon ${className}`}>
            {icon}
        </div>

        <div className="platform-analytics-card-content">
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{description}</small>
        </div>
    </div>
);

const PlatformOverviewAnalytics = () => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    // Filter state
    const [filterType, setFilterType] = useState("months");
    const [selectedMonths, setSelectedMonths] = useState("12");
    const [selectedYear, setSelectedYear] = useState(
        String(new Date().getFullYear())
    );
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    const currentYear = new Date().getFullYear();

    const yearOptions = useMemo(() => {
        return Array.from(
            { length: currentYear - 1999 },
            (_, index) => currentYear - index
        );
    }, [currentYear]);

    // Build API parameters from the selected filter.
    const requestParams = useMemo(() => {
        switch (filterType) {
            case "months":
                return {
                    months: Number(selectedMonths),
                };

            case "currentYear":
                return {
                    year: currentYear,
                };

            case "previousYear":
                return {
                    year: currentYear - 1,
                };

            case "year":
                return {
                    year: Number(selectedYear),
                };

            case "custom":
                if (!startDate || !endDate) {
                    return null;
                }

                if (endDate < startDate) {
                    return null;
                }

                if (startDate > new Date().toISOString().slice(0, 10)) {
                    return null;
                }

                if (endDate > new Date().toISOString().slice(0, 10)) {
                    return null;
                }

                return {
                    startDate,
                    endDate,
                };

            default:
                return {
                    months: 12,
                };
        }
    }, [
        filterType,
        selectedMonths,
        selectedYear,
        startDate,
        endDate,
        currentYear,
    ]);

    const filterDescription = useMemo(() => {
        switch (filterType) {
            case "months":
                return `Last ${selectedMonths} months`;

            case "currentYear":
                return `Current year (${currentYear})`;

            case "previousYear":
                return `Previous year (${currentYear - 1})`;

            case "year":
                return `Year ${selectedYear}`;

            case "custom":
                if (!startDate || !endDate) {
                    return "Select both dates to view analytics";
                }

                return `${startDate} to ${endDate}`;

            default:
                return "Last 12 months";
        }
    }, [
        filterType,
        selectedMonths,
        selectedYear,
        startDate,
        endDate,
        currentYear,
    ]);

    const fetchAnalytics = useCallback(async (params, isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await getPlatformOverviewAnalytics(params);

            if (!response?.success || !response?.data) {
                throw new Error(
                    response?.message ||
                    "Unable to load platform analytics."
                );
            }

            setAnalytics(response.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load platform analytics."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    // Fetch analytics whenever the selected filter changes.
    useEffect(() => {
        if (!requestParams) {
            return;
        }

        fetchAnalytics(requestParams);
    }, [requestParams, fetchAnalytics]);

    const handleFilterChange = (value) => {
        setFilterType(value);
    };

    const handleRefresh = () => {
        if (requestParams) {
            fetchAnalytics(requestParams, true);
        }
    };

    const isCustomDateInvalid =
        filterType === "custom" &&
        startDate &&
        endDate &&
        endDate < startDate;

    const isCustomDateIncomplete =
        filterType === "custom" &&
        (!startDate || !endDate);

    const selectedRevenue =
        analytics?.selectedPeriodSubscriptionRevenue ??
        analytics?.currentMonthSubscriptionRevenue ??
        0;

    const selectedOrganizations =
        analytics?.selectedPeriodNewOrganizations ??
        analytics?.currentMonthNewOrganizations ??
        0;

    const periodLabel =
        analytics?.filterLabel || filterDescription;

    if (loading) {
        return (
            <section className="platform-analytics-section">
                <div className="platform-analytics-loading">
                    Loading revenue and growth analytics...
                </div>
            </section>
        );
    }

    if (error && !analytics) {
        return (
            <section className="platform-analytics-section">
                <div className="platform-analytics-error">
                    <AlertCircle size={19} />
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => fetchAnalytics(requestParams)}
                        disabled={!requestParams}
                    >
                        Retry
                    </button>
                </div>
            </section>
        );
    }

    if (!analytics) {
        return null;
    }

    const revenueItems = analytics.monthlyRevenue || [];
    const growthItems = analytics.monthlyOrganizationGrowth || [];

    return (
        <section className="platform-analytics-section">
            <div className="platform-analytics-header">
                <div>
                    <div className="platform-analytics-eyebrow">
                        <TrendingUp size={16} />
                        Platform Performance
                    </div>

                    <h2>Revenue & Growth Analytics</h2>

                    <p>
                        Monitor subscription revenue and organization
                        registrations across selected periods.
                    </p>
                </div>

                <button
                    type="button"
                    className="platform-analytics-refresh"
                    onClick={handleRefresh}
                    disabled={refreshing || !requestParams}
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "platform-spin" : ""}
                    />
                    {refreshing ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* Date range filters */}
            <div
                className="platform-analytics-filters"
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "flex-end",
                    gap: "14px",
                    padding: "16px",
                    marginBottom: "20px",
                    border: "1px solid #e5e7eb",
                    borderRadius: "10px",
                    background: "#ffffff",
                }}
            >
                <div style={{ minWidth: "220px", flex: "1" }}>
                    <label
                        htmlFor="platformAnalyticsFilter"
                        style={{
                            display: "block",
                            fontSize: "13px",
                            fontWeight: 600,
                            marginBottom: "7px",
                            color: "#374151",
                        }}
                    >
                        <CalendarDays
                            size={14}
                            style={{
                                display: "inline",
                                verticalAlign: "middle",
                                marginRight: "5px",
                            }}
                        />
                        Analytics Period
                    </label>

                    <select
                        id="platformAnalyticsFilter"
                        value={filterType}
                        onChange={(event) =>
                            handleFilterChange(event.target.value)
                        }
                        style={{
                            width: "100%",
                            minHeight: "40px",
                            padding: "8px 10px",
                            border: "1px solid #d1d5db",
                            borderRadius: "7px",
                            background: "#fff",
                            color: "#111827",
                        }}
                    >
                        <optgroup label="Monthly">
                            <option value="months">Last 12 months</option>
                            <option value="months" disabled>
                                Select a month range below
                            </option>
                        </optgroup>

                        <optgroup label="Calendar Year">
                            <option value="currentYear">Current year</option>
                            <option value="previousYear">Previous year</option>
                            <option value="year">Select year</option>
                        </optgroup>

                        <optgroup label="Custom">
                            <option value="custom">Custom date range</option>
                        </optgroup>
                    </select>
                </div>

                {filterType === "months" && (
                    <div style={{ minWidth: "170px" }}>
                        <label
                            htmlFor="platformAnalyticsMonths"
                            style={{
                                display: "block",
                                fontSize: "13px",
                                fontWeight: 600,
                                marginBottom: "7px",
                                color: "#374151",
                            }}
                        >
                            Number of months
                        </label>

                        <select
                            id="platformAnalyticsMonths"
                            value={selectedMonths}
                            onChange={(event) =>
                                setSelectedMonths(event.target.value)
                            }
                            style={{
                                width: "100%",
                                minHeight: "40px",
                                padding: "8px 10px",
                                border: "1px solid #d1d5db",
                                borderRadius: "7px",
                                background: "#fff",
                            }}
                        >
                            <option value="1">Last 1 month</option>
                            <option value="2">Last 2 months</option>
                            <option value="3">Last 3 months</option>
                            <option value="6">Last 6 months</option>
                            <option value="12">Last 12 months</option>
                        </select>
                    </div>
                )}

                {filterType === "year" && (
                    <div style={{ minWidth: "150px" }}>
                        <label
                            htmlFor="platformAnalyticsYear"
                            style={{
                                display: "block",
                                fontSize: "13px",
                                fontWeight: 600,
                                marginBottom: "7px",
                                color: "#374151",
                            }}
                        >
                            Select year
                        </label>

                        <select
                            id="platformAnalyticsYear"
                            value={selectedYear}
                            onChange={(event) =>
                                setSelectedYear(event.target.value)
                            }
                            style={{
                                width: "100%",
                                minHeight: "40px",
                                padding: "8px 10px",
                                border: "1px solid #d1d5db",
                                borderRadius: "7px",
                                background: "#fff",
                            }}
                        >
                            {yearOptions.map((year) => (
                                <option key={year} value={year}>
                                    {year}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {filterType === "custom" && (
                    <>
                        <div style={{ minWidth: "160px" }}>
                            <label
                                htmlFor="platformAnalyticsStartDate"
                                style={{
                                    display: "block",
                                    fontSize: "13px",
                                    fontWeight: 600,
                                    marginBottom: "7px",
                                    color: "#374151",
                                }}
                            >
                                Start date
                            </label>

                            <input
                                id="platformAnalyticsStartDate"
                                type="date"
                                value={startDate}
                                max={new Date().toISOString().slice(0, 10)}
                                onChange={(event) =>
                                    setStartDate(event.target.value)
                                }
                                style={{
                                    width: "100%",
                                    minHeight: "40px",
                                    padding: "8px 10px",
                                    border: "1px solid #d1d5db",
                                    borderRadius: "7px",
                                }}
                            />
                        </div>

                        <div style={{ minWidth: "160px" }}>
                            <label
                                htmlFor="platformAnalyticsEndDate"
                                style={{
                                    display: "block",
                                    fontSize: "13px",
                                    fontWeight: 600,
                                    marginBottom: "7px",
                                    color: "#374151",
                                }}
                            >
                                End date
                            </label>

                            <input
                                id="platformAnalyticsEndDate"
                                type="date"
                                value={endDate}
                                min={startDate || undefined}
                                max={new Date().toISOString().slice(0, 10)}
                                onChange={(event) =>
                                    setEndDate(event.target.value)
                                }
                                style={{
                                    width: "100%",
                                    minHeight: "40px",
                                    padding: "8px 10px",
                                    border: "1px solid #d1d5db",
                                    borderRadius: "7px",
                                }}
                            />
                        </div>
                    </>
                )}

                <div
                    style={{
                        flexBasis: "100%",
                        fontSize: "12px",
                        color: "#6b7280",
                    }}
                >
                    Showing: <strong>{periodLabel}</strong>
                </div>

                {isCustomDateIncomplete && (
                    <div
                        style={{
                            flexBasis: "100%",
                            color: "#b45309",
                            fontSize: "13px",
                        }}
                    >
                        Select both start and end dates to load analytics.
                    </div>
                )}

                {isCustomDateInvalid && (
                    <div
                        style={{
                            flexBasis: "100%",
                            color: "#dc2626",
                            fontSize: "13px",
                        }}
                    >
                        End date cannot be earlier than start date.
                    </div>
                )}
            </div>

            {error && (
                <div className="platform-analytics-warning" role="alert">
                    <AlertCircle size={16} />
                    {error}
                </div>
            )}

            <div className="platform-analytics-summary">
                <AnalyticsCard
                    icon={<Wallet size={21} />}
                    className="platform-analytics-purple"
                    label="Total Subscription Revenue"
                    value={formatCurrency(
                        analytics.totalSubscriptionRevenue
                    )}
                    description="All successfully paid INR orders"
                />

                <AnalyticsCard
                    icon={<IndianRupee size={21} />}
                    className="platform-analytics-green"
                    label="Selected Period Revenue"
                    value={formatCurrency(selectedRevenue)}
                    description={periodLabel}
                />

                <AnalyticsCard
                    icon={<Building2 size={21} />}
                    className="platform-analytics-blue"
                    label="New Organizations"
                    value={formatNumber(selectedOrganizations)}
                    description={periodLabel}
                />

                <AnalyticsCard
                    icon={<TrendingUp size={21} />}
                    className="platform-analytics-orange"
                    label="Managed Units"
                    value={formatNumber(analytics.totalManagedUnits)}
                    description="Distinct units with active ownership"
                />
            </div>

            <div className="platform-analytics-chart-grid">
                <div className="platform-analytics-panel">
                    <div className="platform-analytics-panel-header">
                        <div>
                            <h3>Subscription Revenue</h3>
                            <p>Monthly paid revenue · {periodLabel}</p>
                        </div>
                        <IndianRupee size={20} />
                    </div>

                    <RevenueChart items={revenueItems} />

                    <div className="platform-chart-footnote">
                        Only successful INR subscription payments are included.
                    </div>
                </div>

                <div className="platform-analytics-panel">
                    <div className="platform-analytics-panel-header">
                        <div>
                            <h3>Organization Growth</h3>
                            <p>New registrations · {periodLabel}</p>
                        </div>
                        <Building2 size={20} />
                    </div>

                    <OrganizationGrowthChart items={growthItems} />

                    <div className="platform-chart-footnote">
                        Based on organization creation dates.
                    </div>
                </div>
            </div>
        </section>
    );
};

export default PlatformOverviewAnalytics;
