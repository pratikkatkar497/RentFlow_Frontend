
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    Building2,
    CheckCircle2,
    Clock3,
    CreditCard,
    RefreshCw,
    Users,
    XCircle,
    TrendingUp,
    Layers3,
} from "lucide-react";

import { getSubscriptionPlanAnalytics } from "../../services/adminService";
import "./SubscriptionAnalytics.css";

const STATUS_CONFIG = [
    {
        key: "activeSubscriptions",
        label: "Active",
        className: "active",
    },
    {
        key: "trialSubscriptions",
        label: "Trial",
        className: "trial",
    },
    {
        key: "expiredSubscriptions",
        label: "Expired",
        className: "expired",
    },
    {
        key: "cancelledSubscriptions",
        label: "Cancelled",
        className: "cancelled",
    },
];

const numberValue = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, number) : 0;
};

const formatNumber = (value) =>
    numberValue(value).toLocaleString("en-IN");

const extractAnalytics = (response) => {
    if (response?.success === false) {
        throw new Error(
            response.message || "Unable to load subscription analytics."
        );
    }

    let data = response?.data ?? response;

    if (data?.success === false) {
        throw new Error(
            data.message || "Unable to load subscription analytics."
        );
    }

    if (data?.data !== undefined) {
        data = data.data;
    }

    if (Array.isArray(data)) {
        return data;
    }

    throw new Error(
        "The server returned an unexpected subscription analytics format."
    );
};

const SummaryCard = ({
    icon: Icon,
    label,
    value,
    description,
    color,
}) => (
    <article className="subscription-analytics-card">
        <div className={`subscription-analytics-icon ${color}`}>
            <Icon size={21} />
        </div>

        <div className="subscription-analytics-card-content">
            <span>{label}</span>
            <strong>{formatNumber(value)}</strong>
            <small>{description}</small>
        </div>
    </article>
);

const StatusBadge = ({ value, status }) => (
    <span className={`subscription-status ${status}`}>
        {formatNumber(value)}
    </span>
);

const PlanDistribution = ({ plan }) => {
    const active = numberValue(plan.activeSubscriptions);
    const trial = numberValue(plan.trialSubscriptions);
    const expired = numberValue(plan.expiredSubscriptions);
    const cancelled = numberValue(plan.cancelledSubscriptions);

    const total = active + trial + expired + cancelled;

    const segments = [
        { value: active, className: "active" },
        { value: trial, className: "trial" },
        { value: expired, className: "expired" },
        { value: cancelled, className: "cancelled" },
    ];

    return (
        <div className="subscription-plan-distribution">
            <div className="subscription-plan-distribution-header">
                <strong>{plan.planName || "Unnamed plan"}</strong>
                <span>{formatNumber(total)} subscriptions</span>
            </div>

            <div
                className="subscription-distribution-bar"
                role="img"
                aria-label={`${formatNumber(active)} active, ${formatNumber(
                    trial
                )} trial, ${formatNumber(expired)} expired, ${formatNumber(
                    cancelled
                )} cancelled`}
            >
                {segments.map((segment) => {
                    const percentage =
                        total > 0 ? (segment.value / total) * 100 : 0;

                    return (
                        <span
                            key={segment.className}
                            className={`distribution-segment ${segment.className}`}
                            style={{ width: `${percentage}%` }}
                        />
                    );
                })}
            </div>

            <div className="subscription-distribution-legend">
                {segments.map((segment) => (
                    <span key={segment.className}>
                        <i className={segment.className} />
                        {segment.className}
                        <strong>{formatNumber(segment.value)}</strong>
                    </span>
                ))}
            </div>
        </div>
    );
};

const SubscriptionAnalytics = () => {
    const [analytics, setAnalytics] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);

    const fetchAnalytics = useCallback(async (isRefresh = false) => {
        const requestId = ++requestIdRef.current;

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await getSubscriptionPlanAnalytics();
            const result = extractAnalytics(response);

            if (
                !mountedRef.current ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            setAnalytics(result);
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
                    "Unable to load subscription analytics."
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
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        fetchAnalytics();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [fetchAnalytics]);

    const totals = useMemo(() => {
        return analytics.reduce(
            (result, plan) => ({
                organizations:
                    result.organizations +
                    numberValue(plan.totalOrganizations),

                owners:
                    result.owners +
                    numberValue(plan.totalOwners),

                active:
                    result.active +
                    numberValue(plan.activeSubscriptions),

                trial:
                    result.trial +
                    numberValue(plan.trialSubscriptions),

                expired:
                    result.expired +
                    numberValue(plan.expiredSubscriptions),

                cancelled:
                    result.cancelled +
                    numberValue(plan.cancelledSubscriptions),
            }),
            {
                organizations: 0,
                owners: 0,
                active: 0,
                trial: 0,
                expired: 0,
                cancelled: 0,
            }
        );
    }, [analytics]);

    const totalSubscriptions =
        totals.active +
        totals.trial +
        totals.expired +
        totals.cancelled;

    const hasData = analytics.length > 0;

    if (loading) {
        return (
            <section className="subscription-analytics-section">
                <div className="subscription-analytics-heading">
                    <div>
                        <span className="subscription-analytics-eyebrow">
                            PLATFORM INSIGHTS
                        </span>
                        <h2>Subscription Analytics</h2>
                        <p>
                            Understand plan adoption and subscription
                            performance across organizations.
                        </p>
                    </div>
                </div>

                <div className="subscription-analytics-loading">
                    <RefreshCw size={23} className="subscription-analytics-spin" />
                    <strong>Loading subscription analytics</strong>
                    <span>Fetching the latest plan information...</span>
                </div>
            </section>
        );
    }

    return (
        <section className="subscription-analytics-section">
            <div className="subscription-analytics-heading">
                <div>
                    <span className="subscription-analytics-eyebrow">
                        PLATFORM INSIGHTS
                    </span>

                    <h2>Subscription Analytics</h2>

                    <p>
                        Understand plan adoption and subscription
                        performance across organizations.
                    </p>
                </div>

                <button
                    type="button"
                    className="subscription-analytics-refresh"
                    onClick={() => fetchAnalytics(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={16}
                        className={
                            refreshing ? "subscription-analytics-spin" : ""
                        }
                    />
                    {refreshing ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {error && (
                <div className="subscription-analytics-error" role="alert">
                    <AlertCircle size={18} />

                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => fetchAnalytics(true)}
                        disabled={refreshing}
                    >
                        Retry
                    </button>
                </div>
            )}

            {!hasData && !error ? (
                <div className="subscription-analytics-empty-state">
                    <div>
                        <Layers3 size={27} />
                    </div>

                    <h3>No subscription analytics available</h3>

                    <p>
                        Plan-wise subscription information will appear here
                        when subscription records are available.
                    </p>

                    <button
                        type="button"
                        onClick={() => fetchAnalytics(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw size={15} />
                        Refresh data
                    </button>
                </div>
            ) : hasData ? (
                <>
                    <div className="subscription-analytics-summary">
                        <SummaryCard
                            icon={Building2}
                            label="Organizations"
                            value={totals.organizations}
                            description="Across subscription plans"
                            color="subscription-icon-blue"
                        />

                        <SummaryCard
                            icon={Users}
                            label="Owners Across Plans"
                            value={totals.owners}
                            description="Sum of plan-wise owner counts"
                            color="subscription-icon-purple"
                        />

                        <SummaryCard
                            icon={CheckCircle2}
                            label="Active Subscriptions"
                            value={totals.active}
                            description="Currently active"
                            color="subscription-icon-green"
                        />

                        <SummaryCard
                            icon={Clock3}
                            label="Trial Subscriptions"
                            value={totals.trial}
                            description="Currently in trial"
                            color="subscription-icon-indigo"
                        />

                        <SummaryCard
                            icon={CreditCard}
                            label="Expired Subscriptions"
                            value={totals.expired}
                            description="Subscriptions expired"
                            color="subscription-icon-orange"
                        />

                        <SummaryCard
                            icon={XCircle}
                            label="Cancelled Subscriptions"
                            value={totals.cancelled}
                            description="Subscriptions cancelled"
                            color="subscription-icon-red"
                        />
                    </div>

                    <div className="subscription-analytics-overview">
                        <div className="subscription-analytics-overview-heading">
                            <div>
                                <h3>Subscription Status Overview</h3>
                                <p>
                                    Distribution of current subscription
                                    statuses across all plans.
                                </p>
                            </div>

                            <span className="subscription-total-count">
                                <TrendingUp size={15} />
                                {formatNumber(totalSubscriptions)} total
                            </span>
                        </div>

                        <div className="subscription-overview-bar">
                            {STATUS_CONFIG.map((status) => {
                                const value = totals[
                                    status.key === "activeSubscriptions"
                                        ? "active"
                                        : status.key === "trialSubscriptions"
                                          ? "trial"
                                          : status.key === "expiredSubscriptions"
                                            ? "expired"
                                            : "cancelled"
                                ];

                                const percentage =
                                    totalSubscriptions > 0
                                        ? (value / totalSubscriptions) * 100
                                        : 0;

                                return (
                                    <span
                                        key={status.key}
                                        className={`overview-segment ${status.className}`}
                                        style={{
                                            width: `${percentage}%`,
                                        }}
                                    />
                                );
                            })}
                        </div>

                        <div className="subscription-overview-legend">
                            {STATUS_CONFIG.map((status) => {
                                const value = numberValue(
                                    totals[
                                        status.key === "activeSubscriptions"
                                            ? "active"
                                            : status.key === "trialSubscriptions"
                                              ? "trial"
                                              : status.key === "expiredSubscriptions"
                                                ? "expired"
                                                : "cancelled"
                                    ]
                                );

                                const percentage =
                                    totalSubscriptions > 0
                                        ? (
                                              (value / totalSubscriptions) *
                                              100
                                          ).toFixed(1)
                                        : "0.0";

                                return (
                                    <div
                                        key={status.key}
                                        className="subscription-overview-legend-item"
                                    >
                                        <i className={status.className} />
                                        <span>{status.label}</span>
                                        <strong>{formatNumber(value)}</strong>
                                        <small>{percentage}%</small>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="subscription-analytics-table-card">
                        <div className="subscription-analytics-table-heading">
                            <div>
                                <h3>Plan-wise Breakdown</h3>
                                <p>
                                    Subscription activity and organization
                                    distribution by plan.
                                </p>
                            </div>

                            <span className="subscription-plan-count">
                                {analytics.length}{" "}
                                {analytics.length === 1 ? "Plan" : "Plans"}
                            </span>
                        </div>

                        <div className="subscription-analytics-table-wrapper">
                            <table className="subscription-analytics-table">
                                <thead>
                                    <tr>
                                        <th>Plan</th>
                                        <th>Organizations</th>
                                        <th>Owners</th>
                                        <th>Active</th>
                                        <th>Trial</th>
                                        <th>Expired</th>
                                        <th>Cancelled</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {analytics.map((plan) => (
                                        <tr key={plan.planId}>
                                            <td>
                                                <strong className="subscription-plan-name">
                                                    {plan.planName || "Unnamed plan"}
                                                </strong>
                                            </td>

                                            <td>
                                                {formatNumber(
                                                    plan.totalOrganizations
                                                )}
                                            </td>

                                            <td>
                                                {formatNumber(plan.totalOwners)}
                                            </td>

                                            <td>
                                                <StatusBadge
                                                    value={plan.activeSubscriptions}
                                                    status="active"
                                                />
                                            </td>

                                            <td>
                                                <StatusBadge
                                                    value={plan.trialSubscriptions}
                                                    status="trial"
                                                />
                                            </td>

                                            <td>
                                                <StatusBadge
                                                    value={plan.expiredSubscriptions}
                                                    status="expired"
                                                />
                                            </td>

                                            <td>
                                                <StatusBadge
                                                    value={plan.cancelledSubscriptions}
                                                    status="cancelled"
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>

                                <tfoot>
                                    <tr>
                                        <td>Total</td>
                                        <td>{formatNumber(totals.organizations)}</td>
                                        <td>{formatNumber(totals.owners)}</td>
                                        <td>{formatNumber(totals.active)}</td>
                                        <td>{formatNumber(totals.trial)}</td>
                                        <td>{formatNumber(totals.expired)}</td>
                                        <td>{formatNumber(totals.cancelled)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>

                        <div className="subscription-analytics-mobile-list">
                            {analytics.map((plan) => (
                                <article
                                    className="subscription-analytics-plan-card"
                                    key={plan.planId}
                                >
                                    <div className="subscription-plan-card-heading">
                                        <strong>
                                            {plan.planName || "Unnamed plan"}
                                        </strong>
                                        <span>
                                            {formatNumber(
                                                plan.totalOrganizations
                                            )}{" "}
                                            organizations
                                        </span>
                                    </div>

                                    <div className="subscription-plan-card-metrics">
                                        <div>
                                            <span>Owners</span>
                                            <strong>
                                                {formatNumber(plan.totalOwners)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Active</span>
                                            <strong>
                                                {formatNumber(
                                                    plan.activeSubscriptions
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Trial</span>
                                            <strong>
                                                {formatNumber(
                                                    plan.trialSubscriptions
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Expired</span>
                                            <strong>
                                                {formatNumber(
                                                    plan.expiredSubscriptions
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Cancelled</span>
                                            <strong>
                                                {formatNumber(
                                                    plan.cancelledSubscriptions
                                                )}
                                            </strong>
                                        </div>
                                    </div>

                                    <PlanDistribution plan={plan} />
                                </article>
                            ))}
                        </div>
                    </div>

                    <p className="subscription-analytics-note">
                        Owner counts are distinct within each plan. The
                        combined owner figure adds plan-wise counts and may
                        count an owner more than once if they own organizations
                        on different plans. This report shows current
                        subscription status, not lifetime purchase history.
                    </p>
                </>
            ) : null}
        </section>
    );
};

export default SubscriptionAnalytics;
