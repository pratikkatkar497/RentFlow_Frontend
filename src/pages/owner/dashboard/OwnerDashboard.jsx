
import { useCallback, useEffect, useState } from "react";
import { getOwnerDashboard } from "../../../services/dashboardService";
import "./OwnerDashboard.css";

const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const OwnerDashboard = () => {
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDashboard = useCallback(async (signal) => {
        try {
            setLoading(true);
            setError("");

            const response = await getOwnerDashboard({ signal });

            if (signal?.aborted) return;

            if (response?.success) {
                setDashboard(response.data || null);
            } else {
                setError(response?.message || "Unable to load dashboard.");
            }
        } catch (err) {
            if (signal?.aborted || err.name === "CanceledError" || err.code === "ERR_CANCELED") {
                return;
            }

            console.error("Dashboard error:", err);

            if (err.response?.status === 401) {
                setError("Your session has expired. Please login again.");
            } else if (err.response?.status === 403) {
                setError("You don't have permission to access this dashboard.");
            } else {
                setError("Unable to load dashboard. Please try again.");
            }
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        loadDashboard(controller.signal);

        return () => controller.abort();
    }, [loadDashboard]);

    const handleRetry = () => {
        const controller = new AbortController();
        loadDashboard(controller.signal);
    };

    if (loading) {
        return (
            <div className="dashboard-page">
                <div className="dashboard-header">
                    <div>
                        <h1>Good morning 👋</h1>
                        <p>Loading your rental overview...</p>
                    </div>
                </div>

                <div className="dashboard-stats">
                    {[1, 2, 3, 4].map((item) => (
                        <div className="dashboard-stat-card skeleton-card" key={item}>
                            <div className="skeleton skeleton-title" />
                            <div className="skeleton skeleton-value" />
                            <div className="skeleton skeleton-text" />
                        </div>
                    ))}
                </div>

                <div className="dashboard-loading-grid">
                    <div className="dashboard-card dashboard-skeleton-panel" />
                    <div className="dashboard-card dashboard-skeleton-panel" />
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard-page">
                <div className="dashboard-error">
                    <div className="error-icon">!</div>
                    <h2>Unable to load dashboard</h2>
                    <p>{error}</p>
                    <button className="btn btn-primary" onClick={handleRetry}>
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    if (!dashboard) {
        return (
            <div className="dashboard-page">
                <div className="dashboard-error">
                    <h2>Dashboard data unavailable</h2>
                    <p>We couldn't find dashboard information. Please try again.</p>
                    <button className="btn btn-primary" onClick={handleRetry}>
                        Refresh Dashboard
                    </button>
                </div>
            </div>
        );
    }

    const occupancyRate = Math.min(
        Math.max(Number(dashboard.occupancyRate) || 0, 0),
        100
    );

    return (
        <div className="dashboard-page">
            <header className="dashboard-header">
                <div>
                    <span className="dashboard-eyebrow">OWNER OVERVIEW</span>
                    <h1>Good morning 👋</h1>
                    <p>Here's what's happening with your rentals today.</p>
                </div>
            </header>

            {/* Key metrics */}
            <section className="dashboard-stats" aria-label="Rental statistics">
                <article className="dashboard-stat-card">
                    <div className="stat-card-header">
                        <span className="stat-title">Total Properties</span>
                        <span className="stat-icon stat-icon-blue">🏢</span>
                    </div>
                    <div className="stat-value">
                        {dashboard.totalProperties ?? 0}
                    </div>
                    <div className="stat-description">
                        {dashboard.availableProperties ?? 0} available
                    </div>
                </article>

                <article className="dashboard-stat-card">
                    <div className="stat-card-header">
                        <span className="stat-title">Total Tenants</span>
                        <span className="stat-icon stat-icon-purple">👥</span>
                    </div>
                    <div className="stat-value">
                        {dashboard.totalTenants ?? 0}
                    </div>
                    <div className="stat-description">
                        {dashboard.activeLeases ?? 0} active leases
                    </div>
                </article>

                <article className="dashboard-stat-card">
                    <div className="stat-card-header">
                        <span className="stat-title">Occupancy Rate</span>
                        <span className="stat-icon stat-icon-green">📊</span>
                    </div>
                    <div className="stat-value">{occupancyRate}%</div>
                    <div className="stat-description">
                        {dashboard.occupiedProperties ?? 0} occupied properties
                    </div>
                </article>

                <article className="dashboard-stat-card">
                    <div className="stat-card-header">
                        <span className="stat-title">Monthly Revenue</span>
                        <span className="stat-icon stat-icon-orange">₹</span>
                    </div>
                    <div className="stat-value stat-value-currency">
                        {formatCurrency(dashboard.totalMonthlyRent)}
                    </div>
                    <div className="stat-description">From active leases</div>
                </article>
            </section>

            {/* Revenue and payments */}
            <section className="dashboard-grid">
                <article className="dashboard-card revenue-card">
                    <div className="dashboard-card-header">
                        <div>
                            <h2>Revenue Overview</h2>
                            <p>Current rental revenue</p>
                        </div>
                    </div>

                    <div className="revenue-overview">
                        <div className="revenue-main">
                            <span>Active Lease Rent</span>
                            <strong>{formatCurrency(dashboard.activeLeaseRent)}</strong>
                        </div>

                        <div
                            className="revenue-bar"
                            role="progressbar"
                            aria-label="Occupancy rate"
                            aria-valuenow={occupancyRate}
                            aria-valuemin="0"
                            aria-valuemax="100"
                        >
                            <div
                                className="revenue-bar-fill"
                                style={{ width: `${occupancyRate}%` }}
                            />
                        </div>

                        <div className="revenue-footer">
                            <span>Occupancy</span>
                            <strong>{occupancyRate}%</strong>
                        </div>
                    </div>
                </article>

                <article className="dashboard-card payment-status-card">
                    <div className="dashboard-card-header">
                        <div>
                            <h2>Payment Status</h2>
                            <p>Payment amount overview</p>
                        </div>
                    </div>

                    <div className="payment-status-list">
                        <div className="payment-status-item">
                            <div className="payment-status-label">
                                <span className="status-dot paid" />
                                Paid
                            </div>
                            <strong>{formatCurrency(dashboard.paidAmount)}</strong>
                        </div>

                        <div className="payment-status-item">
                            <div className="payment-status-label">
                                <span className="status-dot pending" />
                                Pending
                            </div>
                            <strong>{formatCurrency(dashboard.pendingAmount)}</strong>
                        </div>

                        <div className="payment-status-item">
                            <div className="payment-status-label">
                                <span className="status-dot overdue" />
                                Overdue
                            </div>
                            <strong>{formatCurrency(dashboard.overdueAmount)}</strong>
                        </div>
                    </div>
                </article>
            </section>

            {/* Rental overview */}
            <section className="dashboard-card recent-payments">
                <div className="dashboard-card-header">
                    <div>
                        <h2>Rental Overview</h2>
                        <p>Current property and lease summary</p>
                    </div>
                </div>

                <div className="overview-grid">
                    <div className="overview-item">
                        <span>Occupied Properties</span>
                        <strong>{dashboard.occupiedProperties ?? 0}</strong>
                    </div>

                    <div className="overview-item">
                        <span>Available Properties</span>
                        <strong>{dashboard.availableProperties ?? 0}</strong>
                    </div>

                    <div className="overview-item">
                        <span>Active Leases</span>
                        <strong>{dashboard.activeLeases ?? 0}</strong>
                    </div>

                    <div className="overview-item">
                        <span>Overdue Amount</span>
                        <strong className="danger-text">
                            {formatCurrency(dashboard.overdueAmount)}
                        </strong>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default OwnerDashboard;
