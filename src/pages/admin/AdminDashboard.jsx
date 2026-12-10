
import React, { useCallback, useEffect, useRef, useState } from "react";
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
import SubscriptionAnalytics from "./SubscriptionAnalytics";
import "./AdminDashboard.css";

const formatNumber = (value) => {
    if (value === null || value === undefined || value === "") return "—";

    const number = Number(value);
    return Number.isFinite(number) ? number.toLocaleString("en-IN") : "—";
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

    return Math.min(100, Math.max(0, Math.round((numerator / denominator) * 100)));
};

const SummaryCard = ({ icon: Icon, tone, label, value, description }) => (
    <article className="admin-summary-card">
        <div className={`admin-summary-icon ${tone}`}>
            <Icon size={21} strokeWidth={2} />
        </div>

        <div className="admin-summary-content">
            <span className="admin-summary-label">{label}</span>
            <strong className="admin-summary-value">{formatNumber(value)}</strong>
            <small>{description}</small>
        </div>
    </article>
);

const StatRow = ({ icon: Icon, label, value, tone = "" }) => (
    <div className="admin-stat-row">
        <div className="admin-stat-info">
            <Icon size={17} aria-hidden="true" />
            <span>{label}</span>
        </div>
        <strong className={tone}>{formatNumber(value)}</strong>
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
            <span
                className="admin-progress-bar"
                style={{ width: `${percentage}%` }}
            />
        </div>
    </div>
);

const Panel = ({ title, description, icon: Icon, children }) => (
    <section className="admin-panel">
        <div className="admin-panel-header">
            <div>
                <h2>{title}</h2>
                <p>{description}</p>
            </div>
            <div className="admin-panel-icon">
                <Icon size={20} />
            </div>
        </div>

        <div className="admin-stat-list">{children}</div>
    </section>
);

const LoadingDashboard = () => (
    <div className="admin-dashboard-page">
        <div className="admin-dashboard-header">
            <div className="admin-dashboard-heading">
                <div className="admin-skeleton admin-skeleton-eyebrow" />
                <div className="admin-skeleton admin-skeleton-title" />
                <div className="admin-skeleton admin-skeleton-subtitle" />
            </div>
            <div className="admin-skeleton admin-skeleton-button" />
        </div>

        <div className="admin-summary-grid">
            {Array.from({ length: 4 }).map((_, index) => (
                <div className="admin-summary-card admin-skeleton-card" key={index}>
                    <div className="admin-skeleton admin-skeleton-icon" />
                    <div className="admin-skeleton-summary-lines">
                        <div className="admin-skeleton admin-skeleton-label" />
                        <div className="admin-skeleton admin-skeleton-value" />
                        <div className="admin-skeleton admin-skeleton-label" />
                    </div>
                </div>
            ))}
        </div>

        <div className="admin-section-grid">
            {Array.from({ length: 6 }).map((_, index) => (
                <div className="admin-panel admin-loading-panel" key={index}>
                    <div className="admin-skeleton admin-skeleton-panel-title" />
                    {Array.from({ length: 4 }).map((__, row) => (
                        <div className="admin-loading-row" key={row}>
                            <div className="admin-skeleton admin-skeleton-row-text" />
                            <div className="admin-skeleton admin-skeleton-row-value" />
                        </div>
                    ))}
                </div>
            ))}
        </div>
    </div>
);

const AdminDashboard = () => {
    const navigate = useNavigate();

    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);

    const fetchDashboard = useCallback(async (isRefresh = false) => {
        const requestId = ++requestIdRef.current;

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await getAdminDashboard();

            if (!response?.success || !response?.data) {
                throw new Error(
                    response?.message || "Unable to load the Super Admin dashboard."
                );
            }

            if (mountedRef.current && requestId === requestIdRef.current) {
                setDashboard(response.data);
            }
        } catch (err) {
            if (!mountedRef.current || requestId !== requestIdRef.current) return;

            let message = "Unable to load the Super Admin dashboard.";

            if (err.response?.status === 401) {
                message = "Your session has expired. Please log in again.";
            } else if (err.response?.status === 403) {
                message = "You do not have permission to access this dashboard.";
            } else {
                message =
                    err.response?.data?.message ||
                    err.message ||
                    message;
            }

            setError(message);
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        fetchDashboard();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [fetchDashboard]);

    if (loading && !dashboard) {
        return <LoadingDashboard />;
    }

    if (!dashboard) {
        return (
            <main className="admin-dashboard-page">
                <section className="admin-state-card" role="alert">
                    <div className="admin-state-icon admin-state-error">
                        <AlertCircle size={27} />
                    </div>
                    <h2>Dashboard unavailable</h2>
                    <p>{error || "We couldn't load platform information right now."}</p>
                    <button
                        type="button"
                        className="admin-primary-button"
                        onClick={() => fetchDashboard()}
                    >
                        <RefreshCw size={17} />
                        Try again
                    </button>
                </section>
            </main>
        );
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
        <main className="admin-dashboard-page">
            <header className="admin-dashboard-header">
                <div className="admin-dashboard-heading">
                    <div className="admin-dashboard-eyebrow">
                        <ShieldCheck size={16} />
                        <span>Platform administration</span>
                    </div>

                    <h1>Platform Overview</h1>
                    <p>
                        Monitor organizations, users, rental operations,
                        payments and subscriptions across RentFlow.
                    </p>
                </div>

                <div className="admin-dashboard-header-actions">
                    <button
                        type="button"
                        className="admin-primary-button"
                        onClick={() => navigate("/admin/subscription-plans/new")}
                    >
                        <Plus size={17} />
                        <span>Create subscription plan</span>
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
                        <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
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

            <section className="admin-summary-grid" aria-label="Platform key metrics">
                <SummaryCard
                    icon={Building2}
                    tone="admin-icon-blue"
                    label="Organizations"
                    value={dashboard.totalOrganizations}
                    description={`${formatNumber(dashboard.activeOrganizations)} active`}
                />
                <SummaryCard
                    icon={Users}
                    tone="admin-icon-purple"
                    label="Total users"
                    value={dashboard.totalUsers}
                    description="Across all organizations"
                />
                <SummaryCard
                    icon={Home}
                    tone="admin-icon-green"
                    label="Properties"
                    value={dashboard.totalProperties}
                    description="Total platform inventory"
                />
                <SummaryCard
                    icon={WalletCards}
                    tone="admin-icon-orange"
                    label="Payments"
                    value={dashboard.totalPayments}
                    description={`${formatNumber(dashboard.paidPayments)} paid`}
                />
            </section>

            <section className="admin-analytics-section">
                <SubscriptionAnalytics />
            </section>

            <div className="admin-section-heading">
                <div>
                    <h2>Platform operations</h2>
                    <p>Live status overview across the main RentFlow modules.</p>
                </div>
                {refreshing && (
                    <span className="admin-refresh-indicator">
                        <span className="admin-refresh-dot" />
                        Updating data
                    </span>
                )}
            </div>

            <div className="admin-section-grid">
                <Panel
                    title="Organizations"
                    description="Organization account status"
                    icon={Building2}
                >
                    <StatRow icon={Building2} label="Total organizations" value={dashboard.totalOrganizations} />
                    <StatRow icon={CheckCircle2} label="Active" value={dashboard.activeOrganizations} tone="admin-success-text" />
                    <StatRow icon={AlertCircle} label="Suspended" value={dashboard.suspendedOrganizations} tone="admin-warning-text" />
                    <StatRow icon={FileText} label="Closed" value={dashboard.closedOrganizations} />
                    <ProgressBar label="Active organization rate" percentage={organizationRate} />
                </Panel>

                <Panel
                    title="Users"
                    description="Accounts grouped by role"
                    icon={Users}
                >
                    <StatRow icon={Users} label="Total users" value={dashboard.totalUsers} />
                    <StatRow icon={ShieldCheck} label="Super admins" value={dashboard.totalSuperAdmins} />
                    <StatRow icon={UserCheck} label="Owners" value={dashboard.totalOwners} />
                    <StatRow icon={Users} label="Managers" value={dashboard.totalManagers} />
                    <StatRow icon={Users} label="Tenant login accounts" value={dashboard.totalTenants} />
                    <StatRow icon={UserCheck} label="Active owners" value={dashboard.activeOwners} tone="admin-success-text" />
                    <StatRow icon={UserCheck} label="Active managers" value={dashboard.activeManagers} tone="admin-success-text" />
                    <StatRow icon={UserCheck} label="Active tenants" value={dashboard.activeTenants} tone="admin-success-text" />
                    <StatRow icon={Home} label="Rental tenant records" value={dashboard.totalTenantRecords} />
                </Panel>

                <Panel
                    title="Leases"
                    description="Lease lifecycle status"
                    icon={FileText}
                >
                    <StatRow icon={FileText} label="Total leases" value={dashboard.totalLeases} />
                    <StatRow icon={CheckCircle2} label="Active" value={dashboard.activeLeases} tone="admin-success-text" />
                    <StatRow icon={AlertCircle} label="Terminated" value={dashboard.terminatedLeases} tone="admin-danger-text" />
                    <StatRow icon={AlertCircle} label="Expired" value={dashboard.expiredLeases} tone="admin-warning-text" />
                    <ProgressBar label="Active lease rate" percentage={activeLeaseRate} />
                </Panel>

                <Panel
                    title="Payments"
                    description="Rental payment status"
                    icon={WalletCards}
                >
                    <StatRow icon={WalletCards} label="Total payments" value={dashboard.totalPayments} />
                    <StatRow icon={CheckCircle2} label="Paid" value={dashboard.paidPayments} tone="admin-success-text" />
                    <StatRow icon={TrendingUp} label="Pending" value={dashboard.pendingPayments} tone="admin-warning-text" />
                    <StatRow icon={AlertCircle} label="Overdue" value={dashboard.overduePayments} tone="admin-danger-text" />
                    <ProgressBar label="Paid payment rate" percentage={paidPaymentRate} />
                </Panel>

                <Panel
                    title="Subscription health"
                    description="Organization subscription lifecycle"
                    icon={CreditCard}
                >
                    <StatRow icon={CreditCard} label="Total subscriptions" value={dashboard.totalSubscriptions} />
                    <StatRow icon={CheckCircle2} label="Active" value={dashboard.activeSubscriptions} tone="admin-success-text" />
                    <StatRow icon={TrendingUp} label="Trial" value={dashboard.trialSubscriptions} />
                    <StatRow icon={AlertCircle} label="Expired" value={dashboard.expiredSubscriptions} tone="admin-warning-text" />
                    <StatRow icon={FileText} label="Cancelled" value={dashboard.cancelledSubscriptions} tone="admin-danger-text" />
                    <ProgressBar label="Active subscription rate" percentage={activeSubscriptionRate} />
                </Panel>

                <Panel
                    title="Property overview"
                    description="Platform property inventory"
                    icon={Home}
                >
                    <StatRow icon={Home} label="Total properties" value={dashboard.totalProperties} />
                    <StatRow icon={Building2} label="Organizations" value={dashboard.totalOrganizations} />
                    <StatRow icon={Users} label="Rental tenant records" value={dashboard.totalTenantRecords} />
                    <StatRow icon={FileText} label="Total leases" value={dashboard.totalLeases} />
                </Panel>
            </div>

            <section className="admin-platform-health">
                <div className="admin-health-header">
                    <div>
                        <span className="admin-health-eyebrow">At a glance</span>
                        <h2>Platform health snapshot</h2>
                        <p>A consolidated view of key operational counts.</p>
                    </div>
                    <div className="admin-health-icon">
                        <ShieldCheck size={22} />
                    </div>
                </div>

                <div className="admin-health-grid">
                    <div className="admin-health-item">
                        <span>Organizations</span>
                        <strong>{formatNumber(dashboard.totalOrganizations)}</strong>
                    </div>
                    <div className="admin-health-item">
                        <span>Users</span>
                        <strong>{formatNumber(dashboard.totalUsers)}</strong>
                    </div>
                    <div className="admin-health-item">
                        <span>Properties</span>
                        <strong>{formatNumber(dashboard.totalProperties)}</strong>
                    </div>
                    <div className="admin-health-item">
                        <span>Active leases</span>
                        <strong>{formatNumber(dashboard.activeLeases)}</strong>
                    </div>
                    <div className="admin-health-item">
                        <span>Paid payments</span>
                        <strong className="admin-success-text">{formatNumber(dashboard.paidPayments)}</strong>
                    </div>
                    <div className="admin-health-item">
                        <span>Overdue payments</span>
                        <strong className="admin-danger-text">{formatNumber(dashboard.overduePayments)}</strong>
                    </div>
                    <div className="admin-health-item">
                        <span>Active subscriptions</span>
                        <strong>{formatNumber(dashboard.activeSubscriptions)}</strong>
                    </div>
                    <div className="admin-health-item">
                        <span>Expired subscriptions</span>
                        <strong className="admin-warning-text">{formatNumber(dashboard.expiredSubscriptions)}</strong>
                    </div>
                </div>
            </section>
        </main>
    );
};

export default AdminDashboard;
