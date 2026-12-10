
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    AlertCircle,
    IndianRupee,
    RefreshCw,
    TrendingUp,
    Building2,
    Wallet,
    CalendarDays,
    BarChart3,
} from "lucide-react";

import { getPlatformOverviewAnalytics } from "../../services/adminService";
import "./PlatformOverviewAnalytics.css";

const MONTH_OPTIONS = [
    { value: "1", label: "Last 1 month" },
    { value: "2", label: "Last 2 months" },
    { value: "3", label: "Last 3 months" },
    { value: "6", label: "Last 6 months" },
    { value: "12", label: "Last 12 months" },
];

const formatNumber = (value) => {
    const number = Number(value ?? 0);

    return Number.isFinite(number)
        ? number.toLocaleString("en-IN")
        : "0";
};

const formatCurrency = (value) => {
    const number = Number(value ?? 0);

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number.isFinite(number) ? number : 0);
};

const getLocalDateString = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const getRevenueCoordinates = (items) => {
    const values = items.map((item) =>
        Math.max(0, Number(item.amount ?? 0) || 0)
    );

    const maximum = Math.max(...values, 1);

    return values.map((value, index) => ({
        x:
            items.length <= 1
                ? 360
                : 40 + (index * 640) / (items.length - 1),
        y: 205 - (value / maximum) * 165,
        value,
        label: items[index].label || items[index].period || "Period",
    }));
};

const AnalyticsCard = ({
    icon,
    label,
    value,
    description,
    className = "",
}) => (
    <article className="platform-analytics-card">
        <div className={`platform-analytics-icon ${className}`}>
            {icon}
        </div>

        <div className="platform-analytics-card-content">
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{description}</small>
        </div>
    </article>
);

const RevenueChart = ({ items }) => {
    const points = useMemo(
        () => getRevenueCoordinates(items),
        [items]
    );

    const line = points
        .map((point) => `${point.x},${point.y}`)
        .join(" ");

    const area = points.length
        ? `40,205 ${line} 680,205`
        : "";

    const hasRevenue = items.some(
        (item) => Number(item.amount ?? 0) > 0
    );

    if (!items.length || !hasRevenue) {
        return (
            <div className="platform-chart-empty">
                <BarChart3 size={25} />
                <span>
                    No subscription revenue recorded in this period.
                </span>
            </div>
        );
    }

    return (
        <div className="platform-chart-container">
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
                        r="4.5"
                        className="platform-chart-point"
                    >
                        <title>
                            {point.label}: {formatCurrency(point.value)}
                        </title>
                    </circle>
                ))}
            </svg>

            <div className="platform-chart-labels">
                {items.map((item, index) => (
                    <span key={`${item.period || item.label}-${index}`}>
                        {item.label || item.period}
                    </span>
                ))}
            </div>

            <div className="platform-chart-data-table-wrapper">
                <table className="platform-chart-data-table">
                    <caption>Monthly subscription revenue data</caption>
                    <thead>
                        <tr>
                            <th>Period</th>
                            <th>Revenue</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={`${item.period || index}-revenue`}>
                                <td>{item.label || item.period}</td>
                                <td>{formatCurrency(item.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const OrganizationGrowthChart = ({ items }) => {
    const maximum = Math.max(
        ...items.map((item) =>
            Math.max(0, Number(item.newOrganizations ?? 0) || 0)
        ),
        1
    );

    const hasGrowth = items.some(
        (item) => Number(item.newOrganizations ?? 0) > 0
    );

    if (!items.length || !hasGrowth) {
        return (
            <div className="platform-chart-empty">
                <Building2 size={25} />
                <span>
                    No new organizations registered in this period.
                </span>
            </div>
        );
    }

    return (
        <div className="platform-growth-chart-container">
            <div
                className="platform-growth-chart"
                role="img"
                aria-label="Monthly new organization registrations"
            >
                {items.map((item, index) => {
                    const value = Math.max(
                        0,
                        Number(item.newOrganizations ?? 0) || 0
                    );

                    const height = (value / maximum) * 100;

                    return (
                        <div
                            className="platform-growth-column"
                            key={`${item.period || item.label}-${index}`}
                            title={`${item.label || item.period}: ${formatNumber(
                                value
                            )} new organizations`}
                        >
                            <strong>{formatNumber(value)}</strong>

                            <div className="platform-growth-bar-area">
                                <div
                                    className="platform-growth-bar"
                                    style={{
                                        height: `${Math.max(
                                            height,
                                            value > 0 ? 5 : 0
                                        )}%`,
                                    }}
                                />
                            </div>

                            <span>{item.label || item.period}</span>
                        </div>
                    );
                })}
            </div>

            <div className="platform-chart-data-table-wrapper">
                <table className="platform-chart-data-table">
                    <caption>Monthly organization growth data</caption>
                    <thead>
                        <tr>
                            <th>Period</th>
                            <th>New organizations</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={`${item.period || index}-growth`}>
                                <td>{item.label || item.period}</td>
                                <td>
                                    {formatNumber(item.newOrganizations)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const PlatformOverviewAnalytics = () => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    // Analytics filters
    const [filterType, setFilterType] = useState("months");
    const [selectedMonths, setSelectedMonths] = useState("12");
    const [selectedYear, setSelectedYear] = useState(
        String(new Date().getFullYear())
    );
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    const currentYear = new Date().getFullYear();
    const today = getLocalDateString();

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const hasLoadedRef = useRef(false);

    const yearOptions = useMemo(
        () =>
            Array.from(
                { length: currentYear - 1999 },
                (_, index) => currentYear - index
            ),
        [currentYear]
    );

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

                if (
                    endDate < startDate ||
                    startDate > today ||
                    endDate > today
                ) {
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
        today,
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

    const fetchAnalytics = useCallback(
        async (params, isManualRefresh = false) => {
            if (!params) return;

            const requestId = ++requestIdRef.current;

            if (isManualRefresh || hasLoadedRef.current) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            try {
                const response = await getPlatformOverviewAnalytics(params);

                if (!response?.success || !response?.data) {
                    throw new Error(
                        response?.message ||
                            "Unable to load platform analytics."
                    );
                }

                if (
                    !mountedRef.current ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }

                setAnalytics(response.data);
                hasLoadedRef.current = true;
            } catch (requestError) {
                if (
                    !mountedRef.current ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }

                setError(
                    requestError?.response?.data?.message ||
                        requestError?.message ||
                        "Unable to load platform analytics."
                );
            } finally {
                if (
                    mountedRef.current &&
                    requestId === requestIdRef.current
                ) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        },
        []
    );

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, []);

    // Fetch whenever a valid filter changes.
    useEffect(() => {
        if (!requestParams) return;

        fetchAnalytics(requestParams);
    }, [requestParams, fetchAnalytics]);

    const handleRefresh = () => {
        if (requestParams && !refreshing) {
            fetchAnalytics(requestParams, true);
        }
    };

    const handleFilterChange = (value) => {
        setFilterType(value);
    };

    const isCustomDateIncomplete =
        filterType === "custom" && (!startDate || !endDate);

    const isCustomDateInvalid =
        filterType === "custom" &&
        startDate &&
        endDate &&
        endDate < startDate;

    const isCustomDateInFuture =
        filterType === "custom" &&
        ((startDate && startDate > today) ||
            (endDate && endDate > today));

    const isFilterInvalid =
        isCustomDateIncomplete ||
        isCustomDateInvalid ||
        isCustomDateInFuture;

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

    const revenueItems = Array.isArray(analytics?.monthlyRevenue)
        ? analytics.monthlyRevenue
        : [];

    const growthItems = Array.isArray(
        analytics?.monthlyOrganizationGrowth
    )
        ? analytics.monthlyOrganizationGrowth
        : [];

    if (loading && !analytics) {
        return (
            <section className="platform-analytics-section">
                <div className="platform-analytics-loading">
                    <RefreshCw
                        size={23}
                        className="platform-spin"
                    />
                    <div>
                        <strong>Loading platform analytics</strong>
                        <span>
                            Retrieving subscription revenue and organization
                            growth...
                        </span>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="platform-analytics-section">
            <div className="platform-analytics-header">
                <div>
                    <div className="platform-analytics-eyebrow">
                        <TrendingUp size={16} />
                        Platform Performance
                    </div>

                    <h2>Revenue &amp; Growth Analytics</h2>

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

            <div className="platform-analytics-filters">
                <div className="platform-filter-field platform-filter-period">
                    <label htmlFor="platformAnalyticsFilter">
                        <CalendarDays size={14} />
                        Analytics Period
                    </label>

                    <select
                        id="platformAnalyticsFilter"
                        value={filterType}
                        onChange={(event) =>
                            handleFilterChange(event.target.value)
                        }
                    >
                        <optgroup label="Monthly">
                            <option value="months">Last N months</option>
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
                    <div className="platform-filter-field">
                        <label htmlFor="platformAnalyticsMonths">
                            Number of months
                        </label>

                        <select
                            id="platformAnalyticsMonths"
                            value={selectedMonths}
                            onChange={(event) =>
                                setSelectedMonths(event.target.value)
                            }
                        >
                            {MONTH_OPTIONS.map((option) => (
                                <option
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {filterType === "year" && (
                    <div className="platform-filter-field">
                        <label htmlFor="platformAnalyticsYear">
                            Select year
                        </label>

                        <select
                            id="platformAnalyticsYear"
                            value={selectedYear}
                            onChange={(event) =>
                                setSelectedYear(event.target.value)
                            }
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
                        <div className="platform-filter-field">
                            <label htmlFor="platformAnalyticsStartDate">
                                Start date
                            </label>

                            <input
                                id="platformAnalyticsStartDate"
                                type="date"
                                value={startDate}
                                max={today}
                                onChange={(event) =>
                                    setStartDate(event.target.value)
                                }
                            />
                        </div>

                        <div className="platform-filter-field">
                            <label htmlFor="platformAnalyticsEndDate">
                                End date
                            </label>

                            <input
                                id="platformAnalyticsEndDate"
                                type="date"
                                value={endDate}
                                min={startDate || undefined}
                                max={today}
                                onChange={(event) =>
                                    setEndDate(event.target.value)
                                }
                            />
                        </div>
                    </>
                )}

                <div className="platform-filter-description">
                    <span>Showing</span>
                    <strong>{filterDescription}</strong>
                    {refreshing && (
                        <span className="platform-filter-updating">
                            Updating...
                        </span>
                    )}
                </div>

                {isCustomDateIncomplete && (
                    <p className="platform-filter-message warning">
                        Select both start and end dates to load analytics.
                    </p>
                )}

                {isCustomDateInvalid && (
                    <p className="platform-filter-message error">
                        End date cannot be earlier than start date.
                    </p>
                )}

                {isCustomDateInFuture && (
                    <p className="platform-filter-message error">
                        Future dates cannot be selected for this report.
                    </p>
                )}
            </div>

            {error && (
                <div
                    className="platform-analytics-error"
                    role="alert"
                >
                    <AlertCircle size={18} />
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => fetchAnalytics(requestParams)}
                        disabled={!requestParams || refreshing}
                    >
                        Retry
                    </button>
                </div>
            )}

            {isFilterInvalid ? (
                <div className="platform-analytics-filter-empty">
                    <CalendarDays size={25} />
                    <strong>Choose a valid date range</strong>
                    <span>
                        Analytics will update automatically once the date
                        range is complete and valid.
                    </span>
                </div>
            ) : analytics ? (
                <>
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
                        <article className="platform-analytics-panel">
                            <div className="platform-analytics-panel-header">
                                <div>
                                    <h3>Subscription Revenue</h3>
                                    <p>
                                        Monthly paid revenue · {periodLabel}
                                    </p>
                                </div>

                                <div className="platform-panel-icon revenue">
                                    <IndianRupee size={19} />
                                </div>
                            </div>

                            <RevenueChart items={revenueItems} />

                            <div className="platform-chart-footnote">
                                Only successful INR subscription payments are
                                included.
                            </div>
                        </article>

                        <article className="platform-analytics-panel">
                            <div className="platform-analytics-panel-header">
                                <div>
                                    <h3>Organization Growth</h3>
                                    <p>
                                        New registrations · {periodLabel}
                                    </p>
                                </div>

                                <div className="platform-panel-icon growth">
                                    <Building2 size={19} />
                                </div>
                            </div>

                            <OrganizationGrowthChart
                                items={growthItems}
                            />

                            <div className="platform-chart-footnote">
                                Based on organization creation dates.
                            </div>
                        </article>
                    </div>
                </>
            ) : (
                <div className="platform-analytics-filter-empty">
                    <AlertCircle size={25} />
                    <strong>Analytics are not available</strong>
                    <span>
                        Try refreshing the report or selecting another period.
                    </span>
                </div>
            )}
        </section>
    );
};

export default PlatformOverviewAnalytics;
