
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertCircle,
    Building2,
    CheckCircle2,
    CreditCard,
    FileText,
    Home,
    Plus,
    RefreshCw,
    ShieldCheck,
    TrendingUp,
    UserCheck,
    Users,
    WalletCards,
} from "lucide-react";

import { getAdminDashboard } from "../../services/adminService";
import PlatformOverviewAnalytics from "./PlatformOverviewAnalytics";
import SubscriptionAnalytics from "./SubscriptionAnalytics";
import "./AdminDashboard.css";

const formatNumber = (value) => {
    if (value === null || value === undefined) {
        return "—";
    }

    return Number(value).toLocaleString("en-IN");
};

const getPercentage = (value, total) => {
    const numerator = Number(value);
    const denominator = Number(total);

    if (
        !Number.isFinite(numerator) ||
        !Number.isFinite(denominator) ||
        denominator <= 0
    ) {
        return 0;
    }

    return Math.min(
        100,
        Math.round((numerator / denominator) * 100)
    );
};

const StatRow = ({ icon, label, value, statusClass = "" }) => (
    <div className="admin-stat-row">
        <div className="admin-stat-info">
            {icon}
            <span>{label}</span>
        </div>

        <strong className={statusClass}>
            {formatNumber(value)}
        </strong>
    </div>
);

const ProgressBar = ({ label, percentage }) => (
    <div className="admin-progress-block">
        <div className="admin-progress-header">
            <span>{label}</span>
            <strong>{percentage}%</strong>
        </div>

        <div
            className="admin-progress"
            role="progressbar"
            aria-label={label}
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
        >
            <div
                className="admin-progress-bar"
                style={{ width: `${percentage}%` }}
            />
        </div>
    </div>
);

const SummaryCard = ({
    icon,
    iconClass,
    label,
    value,
    description,
}) => (
    <div className="admin-summary-card">
        <div className={`admin-summary-icon ${iconClass}`}>
            {icon}
        </div>

        <div>
            <span className="admin-summary-label">{label}</span>
            <strong>{formatNumber(value)}</strong>
            <small>{description}</small>
        </div>
    </div>
);

const Panel = ({ title, description, icon, children }) => (
    <section className="admin-panel">
        <div className="admin-panel-header">
            <div>
                <h2>{title}</h2>
                <p>{description}</p>
            </div>

            {icon}
        </div>

        <div className="admin-stat-list">{children}</div>
    </section>
);

const AdminDashboard = () => {
    const navigate = useNavigate();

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
                    response?.message ||
                    "Unable to load the admin dashboard."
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
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            className="admin-panel admin-loading-panel"
                            key={index}
                        >
                            <div className="admin-skeleton admin-skeleton-panel-title" />

                            {Array.from({ length: 4 }).map((__, row) => (
                                <div className="admin-loading-row" key={row}>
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

    if (error && !dashboard) {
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

    const activeSubscriptionRate = getPercentage(
        dashboard.activeSubscriptions,
        dashboard.totalSubscriptions
    );

    return (
        <div className="admin-dashboard-page">

            {/* Header */}
            <header className="admin-dashboard-header">
                <div>
                    <div className="admin-dashboard-eyebrow">
                        <ShieldCheck size={17} />
                        Platform Administration
                    </div>

                    <h1>Super Admin Dashboard</h1>

                    <p>
                        Monitor RentFlow organizations, users,
                        properties, leases, payments and subscriptions.
                    </p>
                </div>

                <div className="admin-dashboard-header-actions">
                    <button
                        type="button"
                        className="admin-primary-button"
                        onClick={() =>
                            navigate("/admin/subscription-plans/new")
                        }
                    >
                        <Plus size={17} />
                        Create Subscription Plan
                    </button>

                    <button
                        type="button"
                        className="admin-secondary-button"
                        onClick={() => fetchDashboard(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={17}
                            className={refreshing ? "admin-spin" : ""}
                        />
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>
                </div>
            </header>

            {error && (
                <div className="admin-inline-error" role="alert">
                    <AlertCircle size={18} />
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => fetchDashboard(true)}
                        disabled={refreshing}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Summary Cards */}
            <div className="admin-summary-grid">
                <SummaryCard
                    icon={<Building2 size={22} />}
                    iconClass="admin-icon-blue"
                    label="Organizations"
                    value={dashboard.totalOrganizations}
                    description={`${formatNumber(
                        dashboard.activeOrganizations
                    )} active`}
                />

                <SummaryCard
                    icon={<Users size={22} />}
                    iconClass="admin-icon-purple"
                    label="Total Users"
                    value={dashboard.totalUsers}
                    description="Across all organizations"
                />

                <SummaryCard
                    icon={<Home size={22} />}
                    iconClass="admin-icon-green"
                    label="Properties"
                    value={dashboard.totalProperties}
                    description="Platform total"
                />

                <SummaryCard
                    icon={<CreditCard size={22} />}
                    iconClass="admin-icon-orange"
                    label="Payments"
                    value={dashboard.totalPayments}
                    description={`${formatNumber(
                        dashboard.paidPayments
                    )} paid`}
                />
            </div>

            {/* Subscription Analytics */}
            <SubscriptionAnalytics />
            <PlatformOverviewAnalytics />

            {/* Main Dashboard Panels */}
            <div className="admin-section-grid">

                {/* Organizations */}
                <Panel
                    title="Organizations"
                    description="Platform organization status"
                    icon={<Building2 size={21} />}
                >
                    <StatRow
                        icon={<Building2 size={18} />}
                        label="Total Organizations"
                        value={dashboard.totalOrganizations}
                    />

                    <StatRow
                        icon={<CheckCircle2 size={18} />}
                        label="Active"
                        value={dashboard.activeOrganizations}
                        statusClass="admin-success-text"
                    />

                    <StatRow
                        icon={<AlertCircle size={18} />}
                        label="Suspended"
                        value={dashboard.suspendedOrganizations}
                        statusClass="admin-warning-text"
                    />

                    <StatRow
                        icon={<FileText size={18} />}
                        label="Closed"
                        value={dashboard.closedOrganizations}
                    />

                    <ProgressBar
                        label="Active organization rate"
                        percentage={organizationRate}
                    />
                </Panel>

                {/* Users */}
                <Panel
                    title="Users"
                    description="Accounts grouped by role"
                    icon={<Users size={21} />}
                >
                    <StatRow
                        icon={<ShieldCheck size={18} />}
                        label="Total Users"
                        value={dashboard.totalUsers}
                    />

                    <StatRow
                        icon={<ShieldCheck size={18} />}
                        label="Super Admins"
                        value={dashboard.totalSuperAdmins}
                    />

                    <StatRow
                        icon={<UserCheck size={18} />}
                        label="Owners"
                        value={dashboard.totalOwners}
                    />

                    <StatRow
                        icon={<Users size={18} />}
                        label="Managers"
                        value={dashboard.totalManagers}
                    />

                    <StatRow
                        icon={<Users size={18} />}
                        label="Tenant Login Accounts"
                        value={dashboard.totalTenants}
                    />

                    <StatRow
                        icon={<UserCheck size={18} />}
                        label="Active Owners"
                        value={dashboard.activeOwners}
                        statusClass="admin-success-text"
                    />

                    <StatRow
                        icon={<UserCheck size={18} />}
                        label="Active Managers"
                        value={dashboard.activeManagers}
                        statusClass="admin-success-text"
                    />

                    <StatRow
                        icon={<UserCheck size={18} />}
                        label="Active Tenants"
                        value={dashboard.activeTenants}
                        statusClass="admin-success-text"
                    />

                    <StatRow
                        icon={<Home size={18} />}
                        label="Rental Tenant Records"
                        value={dashboard.totalTenantRecords}
                    />
                </Panel>

                {/* Leases */}
                <Panel
                    title="Leases"
                    description="Platform lease status"
                    icon={<FileText size={21} />}
                >
                    <StatRow
                        icon={<FileText size={18} />}
                        label="Total Leases"
                        value={dashboard.totalLeases}
                    />

                    <StatRow
                        icon={<CheckCircle2 size={18} />}
                        label="Active"
                        value={dashboard.activeLeases}
                        statusClass="admin-success-text"
                    />

                    <StatRow
                        icon={<AlertCircle size={18} />}
                        label="Terminated"
                        value={dashboard.terminatedLeases}
                        statusClass="admin-danger-text"
                    />

                    <StatRow
                        icon={<AlertCircle size={18} />}
                        label="Expired"
                        value={dashboard.expiredLeases}
                        statusClass="admin-warning-text"
                    />

                    <ProgressBar
                        label="Active lease rate"
                        percentage={activeLeaseRate}
                    />
                </Panel>

                {/* Payments */}
                <Panel
                    title="Payments"
                    description="Platform payment status"
                    icon={<WalletCards size={21} />}
                >
                    <StatRow
                        icon={<WalletCards size={18} />}
                        label="Total Payments"
                        value={dashboard.totalPayments}
                    />

                    <StatRow
                        icon={<CheckCircle2 size={18} />}
                        label="Paid"
                        value={dashboard.paidPayments}
                        statusClass="admin-success-text"
                    />

                    <StatRow
                        icon={<TrendingUp size={18} />}
                        label="Pending"
                        value={dashboard.pendingPayments}
                        statusClass="admin-warning-text"
                    />

                    <StatRow
                        icon={<AlertCircle size={18} />}
                        label="Overdue"
                        value={dashboard.overduePayments}
                        statusClass="admin-danger-text"
                    />

                    <ProgressBar
                        label="Paid payment rate"
                        percentage={paidPaymentRate}
                    />
                </Panel>

                {/* Subscription Health */}
                <Panel
                    title="Subscription Health"
                    description="Organization subscription status"
                    icon={<CreditCard size={21} />}
                >
                    <StatRow
                        icon={<CreditCard size={18} />}
                        label="Total Subscriptions"
                        value={dashboard.totalSubscriptions}
                    />

                    <StatRow
                        icon={<CheckCircle2 size={18} />}
                        label="Active"
                        value={dashboard.activeSubscriptions}
                        statusClass="admin-success-text"
                    />

                    <StatRow
                        icon={<TrendingUp size={18} />}
                        label="Trial"
                        value={dashboard.trialSubscriptions}
                    />

                    <StatRow
                        icon={<AlertCircle size={18} />}
                        label="Expired"
                        value={dashboard.expiredSubscriptions}
                        statusClass="admin-warning-text"
                    />

                    <StatRow
                        icon={<FileText size={18} />}
                        label="Cancelled"
                        value={dashboard.cancelledSubscriptions}
                        statusClass="admin-danger-text"
                    />

                    <ProgressBar
                        label="Active subscription rate"
                        percentage={activeSubscriptionRate}
                    />
                </Panel>

                {/* Property Overview */}
                <Panel
                    title="Property Overview"
                    description="Platform property inventory"
                    icon={<Home size={21} />}
                >
                    <StatRow
                        icon={<Home size={18} />}
                        label="Total Properties"
                        value={dashboard.totalProperties}
                    />

                    <StatRow
                        icon={<Building2 size={18} />}
                        label="Organizations"
                        value={dashboard.totalOrganizations}
                    />

                    <StatRow
                        icon={<Users size={18} />}
                        label="Rental Tenant Records"
                        value={dashboard.totalTenantRecords}
                    />

                    <StatRow
                        icon={<FileText size={18} />}
                        label="Total Leases"
                        value={dashboard.totalLeases}
                    />
                </Panel>
            </div>

            {/* Platform Health */}
            <section className="admin-platform-health">
                <div className="admin-health-header">
                    <div>
                        <h2>Platform Overview</h2>
                        <p>Current RentFlow platform activity</p>
                    </div>

                    <ShieldCheck size={22} />
                </div>

                <div className="admin-health-grid">
                    <div className="admin-health-item">
                        <span>Organizations</span>
                        <strong>
                            {formatNumber(dashboard.totalOrganizations)}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Users</span>
                        <strong>
                            {formatNumber(dashboard.totalUsers)}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Properties</span>
                        <strong>
                            {formatNumber(dashboard.totalProperties)}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Active Leases</span>
                        <strong>
                            {formatNumber(dashboard.activeLeases)}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Paid Payments</span>
                        <strong>
                            {formatNumber(dashboard.paidPayments)}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Overdue Payments</span>
                        <strong className="admin-danger-text">
                            {formatNumber(dashboard.overduePayments)}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Active Subscriptions</span>
                        <strong>
                            {formatNumber(dashboard.activeSubscriptions)}
                        </strong>
                    </div>

                    <div className="admin-health-item">
                        <span>Expired Subscriptions</span>
                        <strong>
                            {formatNumber(dashboard.expiredSubscriptions)}
                        </strong>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AdminDashboard;
