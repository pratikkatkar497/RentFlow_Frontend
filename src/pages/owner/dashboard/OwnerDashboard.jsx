import { useEffect, useState } from "react";
import { getOwnerDashboard } from "../../../services/dashboardService";
import "./OwnerDashboard.css";

const OwnerDashboard = () => {

    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDashboard = async () => {

        try {

            setLoading(true);
            setError("");

            const response = await getOwnerDashboard();

            if (response.success) {
                setDashboard(response.data);
            } else {
                setError(
                    response.message ||
                    "Unable to load dashboard."
                );
            }

        } catch (error) {

            console.error("Dashboard error:", error);

            if (error.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (error.response?.status === 403) {
                setError(
                    "You don't have permission to access this dashboard."
                );
            } else {
                setError(
                    "Unable to load dashboard. Please try again."
                );
            }

        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        loadDashboard();
    }, []);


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
                        <div
                            className="dashboard-stat-card skeleton-card"
                            key={item}
                        >
                            <div className="skeleton skeleton-title"></div>
                            <div className="skeleton skeleton-value"></div>
                            <div className="skeleton skeleton-text"></div>
                        </div>
                    ))}

                </div>

            </div>
        );
    }


    if (error) {
        return (
            <div className="dashboard-page">

                <div className="dashboard-error">

                    <div className="error-icon">
                        !
                    </div>

                    <h2>Unable to load dashboard</h2>

                    <p>{error}</p>

                    <button
                        className="btn btn-primary"
                        onClick={loadDashboard}
                    >
                        Try Again
                    </button>

                </div>

            </div>
        );
    }


    return (
        <div className="dashboard-page">

            {/* Header */}

            <div className="dashboard-header">

                <div>
                    <h1>Good morning 👋</h1>

                    <p>
                        Here's what's happening with your rentals today.
                    </p>
                </div>

            </div>


            {/* KPI Cards */}

            <section className="dashboard-stats">

                <div className="dashboard-stat-card">

                    <div className="stat-card-header">

                        <span className="stat-title">
                            Total Properties
                        </span>

                        <span className="stat-icon">
                            🏢
                        </span>

                    </div>

                    <div className="stat-value">
                        {dashboard.totalProperties}
                    </div>

                    <div className="stat-description">
                        {dashboard.availableProperties} available
                    </div>

                </div>


                <div className="dashboard-stat-card">

                    <div className="stat-card-header">

                        <span className="stat-title">
                            Total Tenants
                        </span>

                        <span className="stat-icon">
                            👥
                        </span>

                    </div>

                    <div className="stat-value">
                        {dashboard.totalTenants}
                    </div>

                    <div className="stat-description">
                        {dashboard.activeLeases} active leases
                    </div>

                </div>


                <div className="dashboard-stat-card">

                    <div className="stat-card-header">

                        <span className="stat-title">
                            Occupancy Rate
                        </span>

                        <span className="stat-icon">
                            📊
                        </span>

                    </div>

                    <div className="stat-value">
                        {dashboard.occupancyRate}%
                    </div>

                    <div className="stat-description">
                        {dashboard.occupiedProperties} occupied properties
                    </div>

                </div>


                <div className="dashboard-stat-card">

                    <div className="stat-card-header">

                        <span className="stat-title">
                            Monthly Revenue
                        </span>

                        <span className="stat-icon">
                            ₹
                        </span>

                    </div>

                    <div className="stat-value">
                        ₹{Number(
                            dashboard.totalMonthlyRent || 0
                        ).toLocaleString("en-IN")}
                    </div>

                    <div className="stat-description">
                        From active leases
                    </div>

                </div>

            </section>


            {/* Dashboard Grid */}

            <section className="dashboard-grid">

                {/* Revenue Overview */}

                <div className="dashboard-card revenue-card">

                    <div className="dashboard-card-header">

                        <div>
                            <h2>Revenue Overview</h2>

                            <p>
                                Current rental revenue
                            </p>
                        </div>

                    </div>

                    <div className="revenue-overview">

                        <div className="revenue-main">

                            <span>
                                Active Lease Rent
                            </span>

                            <strong>
                                ₹{Number(
                                    dashboard.activeLeaseRent || 0
                                ).toLocaleString("en-IN")}
                            </strong>

                        </div>

                        <div className="revenue-bar">

                            <div
                                className="revenue-bar-fill"
                                style={{
                                    width: `${Math.min(
                                        dashboard.occupancyRate,
                                        100
                                    )}%`
                                }}
                            ></div>

                        </div>

                        <div className="revenue-footer">

                            <span>
                                Occupancy
                            </span>

                            <strong>
                                {dashboard.occupancyRate}%
                            </strong>

                        </div>

                    </div>

                </div>


                {/* Payment Status */}

                <div className="dashboard-card payment-status-card">

                    <div className="dashboard-card-header">

                        <div>
                            <h2>Payment Status</h2>

                            <p>
                                Payment amount overview
                            </p>
                        </div>

                    </div>


                    <div className="payment-status-list">

                        <div className="payment-status-item">

                            <div className="payment-status-label">
                                <span className="status-dot paid"></span>
                                Paid
                            </div>

                            <strong>
                                ₹{Number(
                                    dashboard.paidAmount || 0
                                ).toLocaleString("en-IN")}
                            </strong>

                        </div>


                        <div className="payment-status-item">

                            <div className="payment-status-label">
                                <span className="status-dot pending"></span>
                                Pending
                            </div>

                            <strong>
                                ₹{Number(
                                    dashboard.pendingAmount || 0
                                ).toLocaleString("en-IN")}
                            </strong>

                        </div>


                        <div className="payment-status-item">

                            <div className="payment-status-label">
                                <span className="status-dot overdue"></span>
                                Overdue
                            </div>

                            <strong>
                                ₹{Number(
                                    dashboard.overdueAmount || 0
                                ).toLocaleString("en-IN")}
                            </strong>

                        </div>

                    </div>

                </div>

            </section>


            {/* Dashboard Information */}

            <section className="dashboard-card recent-payments">

                <div className="dashboard-card-header">

                    <div>
                        <h2>Rental Overview</h2>

                        <p>
                            Current property and lease summary
                        </p>
                    </div>

                </div>


                <div className="overview-grid">

                    <div className="overview-item">
                        <span>Occupied Properties</span>
                        <strong>
                            {dashboard.occupiedProperties}
                        </strong>
                    </div>

                    <div className="overview-item">
                        <span>Available Properties</span>
                        <strong>
                            {dashboard.availableProperties}
                        </strong>
                    </div>

                    <div className="overview-item">
                        <span>Active Leases</span>
                        <strong>
                            {dashboard.activeLeases}
                        </strong>
                    </div>

                    <div className="overview-item">
                        <span>Overdue Amount</span>
                        <strong className="danger-text">
                            ₹{Number(
                                dashboard.overdueAmount || 0
                            ).toLocaleString("en-IN")}
                        </strong>
                    </div>

                </div>

            </section>

        </div>
    );
};

export default OwnerDashboard;