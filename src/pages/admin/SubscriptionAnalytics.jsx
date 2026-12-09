
import React, { useCallback, useEffect, useState } from "react";
import {
    AlertCircle,
    Building2,
    CheckCircle2,
    CreditCard,
    RefreshCw,
    Users,
} from "lucide-react";

import { getSubscriptionPlanAnalytics } from "../../services/adminService";
import "./SubscriptionAnalytics.css";

const formatNumber = (value) => {
    if (value === null || value === undefined) {
        return "—";
    }

    return Number(value).toLocaleString("en-IN");
};

const SummaryCard = ({ icon, label, value, description, color }) => (
    <div className="subscription-analytics-card">
        <div className={`subscription-analytics-icon ${color}`}>
            {icon}
        </div>

        <div className="subscription-analytics-card-content">
            <span>{label}</span>
            <strong>{formatNumber(value)}</strong>
            <small>{description}</small>
        </div>
    </div>
);

const SubscriptionAnalytics = () => {
    const [analytics, setAnalytics] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const fetchAnalytics = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await getSubscriptionPlanAnalytics();

            if (!response?.success || !Array.isArray(response?.data)) {
                throw new Error(
                    response?.message ||
                    "Unable to load subscription analytics."
                );
            }

            setAnalytics(response.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load subscription analytics."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchAnalytics();
    }, [fetchAnalytics]);

    const totals = analytics.reduce(
        (result, plan) => ({
            organizations:
                result.organizations + Number(plan.totalOrganizations || 0),
            ownerPlanMemberships:
                result.ownerPlanMemberships + Number(plan.totalOwners || 0),
            active:
                result.active + Number(plan.activeSubscriptions || 0),
            trial:
                result.trial + Number(plan.trialSubscriptions || 0),
            expired:
                result.expired + Number(plan.expiredSubscriptions || 0),
            cancelled:
                result.cancelled + Number(plan.cancelledSubscriptions || 0),
        }),
        {
            organizations: 0,
            ownerPlanMemberships: 0,
            active: 0,
            trial: 0,
            expired: 0,
            cancelled: 0,
        }
    );

    if (loading) {
        return (
            <section className="subscription-analytics-section">
                <div className="subscription-analytics-heading">
                    <div>
                        <h2>Subscription Analytics</h2>
                        <p>Loading plan-wise subscription information...</p>
                    </div>
                </div>

                <div className="subscription-analytics-loading">
                    Loading subscription analytics...
                </div>
            </section>
        );
    }

    return (
        <section className="subscription-analytics-section">
            <div className="subscription-analytics-heading">
                <div>
                    <h2>Subscription Analytics</h2>
                    <p>
                        Organization and owner distribution across subscription
                        plans
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-secondary-button"
                    onClick={() => fetchAnalytics(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "admin-spin" : ""}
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

            {!error && (
                <>
                    <div className="subscription-analytics-summary">
                        <SummaryCard
                            icon={<Building2 size={21} />}
                            label="Subscribed Organizations"
                            value={totals.organizations}
                            description="Across all plans"
                            color="subscription-icon-blue"
                        />

                        <SummaryCard
                            icon={<Users size={21} />}
                            label="Owners Across Plans"
                            value={totals.ownerPlanMemberships}
                            description="Sum of per-plan distinct owner counts"
                            color="subscription-icon-purple"
                        />

                        <SummaryCard
                            icon={<CheckCircle2 size={21} />}
                            label="Active Subscriptions"
                            value={totals.active}
                            description="Currently active"
                            color="subscription-icon-green"
                        />

                        <SummaryCard
                            icon={<CreditCard size={21} />}
                            label="Expired Subscriptions"
                            value={totals.expired}
                            description="Expired subscriptions"
                            color="subscription-icon-orange"
                        />
                    </div>

                    <div className="subscription-analytics-table-card">
                        <div className="subscription-analytics-table-heading">
                            <div>
                                <h3>Plan-wise Breakdown</h3>
                                <p>
                                    Current subscription status grouped by plan
                                </p>
                            </div>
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
                                    {analytics.length > 0 ? (
                                        analytics.map((plan) => (
                                            <tr key={plan.planId}>
                                                <td>
                                                    <strong className="subscription-plan-name">
                                                        {plan.planName}
                                                    </strong>
                                                </td>

                                                <td>
                                                    {formatNumber(
                                                        plan.totalOrganizations
                                                    )}
                                                </td>

                                                <td>
                                                    {formatNumber(
                                                        plan.totalOwners
                                                    )}
                                                </td>

                                                <td>
                                                    <span className="subscription-status active">
                                                        {formatNumber(
                                                            plan.activeSubscriptions
                                                        )}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span className="subscription-status trial">
                                                        {formatNumber(
                                                            plan.trialSubscriptions
                                                        )}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span className="subscription-status expired">
                                                        {formatNumber(
                                                            plan.expiredSubscriptions
                                                        )}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span className="subscription-status cancelled">
                                                        {formatNumber(
                                                            plan.cancelledSubscriptions
                                                        )}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td
                                                colSpan="7"
                                                className="subscription-analytics-empty"
                                            >
                                                No subscription analytics
                                                available.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>

                                {analytics.length > 0 && (
                                    <tfoot>
                                        <tr>
                                            <td>Total</td>
                                            <td>
                                                {formatNumber(
                                                    totals.organizations
                                                )}
                                            </td>
                                            <td>
                                                {formatNumber(
                                                    totals.ownerPlanMemberships
                                                )}
                                            </td>
                                            <td>{formatNumber(totals.active)}</td>
                                            <td>{formatNumber(totals.trial)}</td>
                                            <td>{formatNumber(totals.expired)}</td>
                                            <td>
                                                {formatNumber(totals.cancelled)}
                                            </td>
                                        </tr>
                                    </tfoot>
                                )}
                            </table>
                        </div>
                    </div>

                    <p className="subscription-analytics-note">
                        Note: Owner counts are distinct within each plan.
                        The combined owner figure adds plan-wise counts and
                        may count an owner more than once if they own
                        organizations on different plans. This report shows
                        current subscriptions, not lifetime purchase history.
                    </p>
                </>
            )}
        </section>
    );
};

export default SubscriptionAnalytics;
