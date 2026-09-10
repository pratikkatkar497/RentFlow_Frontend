
import React, { useCallback, useEffect, useState } from "react";
import {
    Building2,
    CheckCircle2,
    CreditCard,
    FileText,
    Home,
    RefreshCw,
    ShieldCheck,
    TrendingUp,
    UserCheck,
    Users,
    WalletCards,
    AlertCircle,
} from "lucide-react";
import { getAdminDashboard } from "../../services/adminService";
import "./AdminDashboard.css";

const AdminDashboard = () => {
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const fetchDashboard = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await getAdminDashboard();

            if (!response?.success || !response?.data) {
                throw new Error(
                    response?.message || "Unable to load admin dashboard."
                );
            }

            setDashboard(response.data);
        } catch (err) {
            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please log in again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You do not have permission to access the Super Admin dashboard."
                );
            } else if (err.response?.data?.message) {
                setError(err.response.data.message);
            } else {
                setError(
                    err.message ||
                    "Unable to load the admin dashboard."
                );
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    const formatNumber = (value) => {
        if (value === null || value === undefined) {
            return "—";
        }

        return Number(value).toLocaleString("en-IN");
    };

    const getPercentage = (value, total) => {
        if (!total || total <= 0) {
            return 0;
        }

        return Math.round((value / total) * 100);
    };

    if (loading) {
        return (
            <div className="admin-dashboard-page">
                <div className="admin-dashboard-header">
                    <div>
                        <div className="admin-skeleton admin-skeleton-title" />
                        <div className="admin-skeleton admin-skeleton-subtitle" />
                    </div>

                    <div className="admin-skeleton admin-skeleton-button" />
                </div>

                <div className="admin-summary-grid">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div
                            className="admin-summary-card admin-skeleton-card"
                            key={index}
                        >
                            <div className="admin-skeleton admin-skeleton-icon" />
                            <div className="admin-skeleton admin-skeleton-value" />
                            <div className="admin-skeleton admin-skeleton-label" />
                        </div>
                    ))}
                </div>

                <div className="admin-section-grid">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div
                            className="admin-panel admin-loading-panel"
                            key={index}
                        >
                            <div className="admin-skeleton admin-skeleton-panel-title" />

                            {Array.from({ length: 3 }).map((__, row) => (
                                <div
                                    className="admin-loading-row"
                                    key={row}
                                >
                                    <div className="admin-skeleton admin-skeleton-row-icon" />
                                    <div className="admin-skeleton admin-skeleton-row-text" />
                                    <div className="admin-skeleton admin-skeleton-row-value" />
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="admin-dashboard-page">
                <div className="admin-state-card">
                    <div className="admin-state-icon admin-state-error">
                        <AlertCircle size={30} />
                    </div>

                    <h2>Unable to load dashboard</h2>

                    <p>{error}</p>

                    <button
                        type="button"
                        className="admin-primary-button"
                        onClick={() => fetchDashboard()}
                    >
                        <RefreshCw size={17} />
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    if (!dashboard) {
        return null;
    }

    const organizationRate = getPercentage(
        dashboard.activeOrganizations,
        dashboard.totalOrganizations
    );

    const activeLeaseRate = getPercentage(
        dashboard.activeLeases,
        dashboard.totalLeases
    );

    const paidPaymentRate = getPercentage(
        dashboard.paidPayments,
        dashboard.totalPayments
    );

    return (
        <div className="admin-dashboard-page">

            {/* Header */}
            <div className="admin-dashboard-header">
                <div>
                    <div className="admin-dashboard-eyebrow">
                        <ShieldCheck size={17} />
                        Platform Administration
                    </div>

                    <h1>Super Admin Dashboard</h1>

                    <p>
                        Monitor RentFlow platform activity,
                        organizations, users, leases and payments.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-secondary-button"
                    onClick={() => fetchDashboard(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={17}
                        className={
                            refreshing
                                ? "admin-spin"
                                : ""
                        }
                    />
                    {refreshing ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* Summary Cards */}
            <div className="admin-summary-grid">

                <div className="admin-summary-card">
                    <div className="admin-summary-icon admin-icon-blue">
                        <Building2 size={22} />
                    </div>

                    <div>
                        <span className="admin-summary-label">
                            Organizations
                        </span>

                        <strong>
                            {formatNumber(
                                dashboard.totalOrganizations
                            )}
                        </strong>

                        <small>
                            {formatNumber(
                                dashboard.activeOrganizations
                            )} active
                        </small>
                    </div>
                </div>

                <div className="admin-summary-card">
                    <div className="admin-summary-icon admin-icon-purple">
                        <Users size={22} />
                    </div>

                    <div>
                        <span className="admin-summary-label">
                            Total Users
                        </span>

                        <strong>
                            {formatNumber(
                                dashboard.totalUsers
                            )}
                        </strong>

                        <small>
                            Across all organizations
                        </small>
                    </div>
                </div>

                <div className="admin-summary-card">
                    <div className="admin-summary-icon admin-icon-green">
                        <Home size={22} />
                    </div>

                    <div>
                        <span className="admin-summary-label">
                            Properties
                        </span>

                        <strong>
                            {formatNumber(
                                dashboard.totalProperties
                            )}
                        </strong>

                        <small>
                            Platform total
                        </small>
                    </div>
                </div>

                <div className="admin-summary-card">
                    <div className="admin-summary-icon admin-icon-orange">
                        <CreditCard size={22} />
                    </div>

                    <div>
                        <span className="admin-summary-label">
                            Payments
                        </span>

                        <strong>
                            {formatNumber(
                                dashboard.totalPayments
                            )}
                        </strong>

                        <small>
                            {formatNumber(
                                dashboard.paidPayments
                            )} paid
                        </small>
                    </div>
                </div>

            </div>

            {/* Platform Overview */}
            <div className="admin-section-grid">

                {/* Organizations */}
                <section className="admin-panel">
                    <div className="admin-panel-header">
                        <div>
                            <h2>Organizations</h2>
                            <p>Platform organization status</p>
                        </div>

                        <Building2 size={21} />
                    </div>

                    <div className="admin-stat-list">

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <Building2 size={18} />
                                <span>Total Organizations</span>
                            </div>

                            <strong>
                                {formatNumber(
                                    dashboard.totalOrganizations
                                )}
                            </strong>
                        </div>

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <CheckCircle2 size={18} />
                                <span>Active Organizations</span>
                            </div>

                            <strong className="admin-success-text">
                                {formatNumber(
                                    dashboard.activeOrganizations
                                )}
                            </strong>
                        </div>

                        <div className="admin-progress-block">
                            <div className="admin-progress-header">
                                <span>Active rate</span>
                                <strong>
                                    {organizationRate}%
                                </strong>
                            </div>

                            <div className="admin-progress">
                                <div
                                    className="admin-progress-bar"
                                    style={{
                                        width: `${organizationRate}%`,
                                    }}
                                />
                            </div>
                        </div>

                    </div>
                </section>

                {/* Users */}
                <section className="admin-panel">
                    <div className="admin-panel-header">
                        <div>
                            <h2>Users</h2>
                            <p>Platform users by role</p>
                        </div>

                        <Users size={21} />
                    </div>

                    <div className="admin-stat-list">

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <ShieldCheck size={18} />
                                <span>Total Users</span>
                            </div>

                            <strong>
                                {formatNumber(
                                    dashboard.totalUsers
                                )}
                            </strong>
                        </div>

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <UserCheck size={18} />
                                <span>Owners</span>
                            </div>

                            <strong>
                                {formatNumber(
                                    dashboard.totalOwners
                                )}
                            </strong>
                        </div>

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <Users size={18} />
                                <span>Managers</span>
                            </div>

                            <strong>
                                {formatNumber(
                                    dashboard.totalManagers
                                )}
                            </strong>
                        </div>

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <Users size={18} />
                                <span>Tenants</span>
                            </div>

                            <strong>
                                {formatNumber(
                                    dashboard.totalTenants
                                )}
                            </strong>
                        </div>

                    </div>
                </section>

                {/* Leases */}
                <section className="admin-panel">
                    <div className="admin-panel-header">
                        <div>
                            <h2>Leases</h2>
                            <p>Platform lease status</p>
                        </div>

                        <FileText size={21} />
                    </div>

                    <div className="admin-stat-list">

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <FileText size={18} />
                                <span>Total Leases</span>
                            </div>

                            <strong>
                                {formatNumber(
                                    dashboard.totalLeases
                                )}
                            </strong>
                        </div>

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <TrendingUp size={18} />
                                <span>Active</span>
                            </div>

                            <strong className="admin-success-text">
                                {formatNumber(
                                    dashboard.activeLeases
                                )}
                            </strong>
                        </div>

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <AlertCircle size={18} />
                                <span>Terminated</span>
                            </div>

                            <strong className="admin-danger-text">
                                {formatNumber(
                                    dashboard.terminatedLeases
                                )}
                            </strong>
                        </div>

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <AlertCircle size={18} />
                                <span>Expired</span>
                            </div>

                            <strong className="admin-warning-text">
                                {formatNumber(
                                    dashboard.expiredLeases
                                )}
                            </strong>
                        </div>

                        <div className="admin-progress-block">
                            <div className="admin-progress-header">
                                <span>Active lease rate</span>
                                <strong>
                                    {activeLeaseRate}%
                                </strong>
                            </div>

                            <div className="admin-progress">
                                <div
                                    className="admin-progress-bar"
                                    style={{
                                        width: `${activeLeaseRate}%`,
                                    }}
                                />
                            </div>
                        </div>

                    </div>
                </section>

                {/* Payments */}
                <section className="admin-panel">
                    <div className="admin-panel-header">
                        <div>
                            <h2>Payments</h2>
                            <p>Platform payment status</p>
                        </div>

                        <WalletCards size={21} />
                    </div>

                    <div className="admin-stat-list">

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <WalletCards size={18} />
                                <span>Total Payments</span>
                            </div>

                            <strong>
                                {formatNumber(
                                    dashboard.totalPayments
                                )}
                            </strong>
                        </div>

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <CheckCircle2 size={18} />
                                <span>Paid</span>
                            </div>

                            <strong className="admin-success-text">
                                {formatNumber(
                                    dashboard.paidPayments
                                )}
                            </strong>
                        </div>

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <TrendingUp size={18} />
                                <span>Pending</span>
                            </div>

                            <strong className="admin-warning-text">
                                {formatNumber(
                                    dashboard.pendingPayments
                                )}
                            </strong>
                        </div>

                        <div className="admin-stat-row">
                            <div className="admin-stat-info">
                                <AlertCircle size={18} />
                                <span>Overdue</span>
                            </div>

                            <strong className="admin-danger-text">
                                {formatNumber(
                                    dashboard.overduePayments
                                )}
                            </strong>
                        </div>

                        <div className="admin-progress-block">
                            <div className="admin-progress-header">
                                <span>Paid payment rate</span>
                                <strong>
                                    {paidPaymentRate}%
                                </strong>
                            </div>

                            <div className="admin-progress">
                                <div
                                    className="admin-progress-bar"
                                    style={{
                                        width: `${paidPaymentRate}%`,
                                    }}
                                />
                            </div>
                        </div>

                    </div>
                </section>

            </div>

            {/* Platform Health */}
            <section className="admin-platform-health">

                <div className="admin-health-header">
                    <div>
                        <h2>Platform Overview</h2>
                        <p>
                            Current RentFlow platform activity
                        </p>
                    </div>

                    <ShieldCheck size={22} />
                </div>

                <div className="admin-health-grid">

                    <div className="admin-health-item">
                        <span>Organizations</span>
                        <strong>
                            {formatNumber(
                                dashboard.totalOrganizations
                            )}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Users</span>
                        <strong>
                            {formatNumber(
                                dashboard.totalUsers
                            )}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Properties</span>
                        <strong>
                            {formatNumber(
                                dashboard.totalProperties
                            )}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Active Leases</span>
                        <strong>
                            {formatNumber(
                                dashboard.activeLeases
                            )}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Paid Payments</span>
                        <strong>
                            {formatNumber(
                                dashboard.paidPayments
                            )}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Overdue Payments</span>
                        <strong className="admin-danger-text">
                            {formatNumber(
                                dashboard.overduePayments
                            )}
                        </strong>
                    </div>

                </div>

            </section>

        </div>
    );
};

export default AdminDashboard;

