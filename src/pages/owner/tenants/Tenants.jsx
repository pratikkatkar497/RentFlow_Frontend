import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getTenants } from "../../../services/tenantService";

import "./Tenants.css";

const Tenants = () => {
    const navigate = useNavigate();

    const [tenants, setTenants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    useEffect(() => {
        loadTenants();
    }, []);

    const loadTenants = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getTenants();

            console.log("GET /tenants response:", response);

            const pageData = response?.data || response;

            if (Array.isArray(pageData)) {
                setTenants(pageData);
            } else if (Array.isArray(pageData?.content)) {
                setTenants(pageData.content);
            } else {
                setTenants([]);
            }

        } catch (err) {
            console.error("Failed to load tenants:", err);

            setError(
                err.response?.data?.message ||
                "Failed to load tenants."
            );

            setTenants([]);
        } finally {
            setLoading(false);
        }
    };

    const filteredTenants = useMemo(() => {
        let result = Array.isArray(tenants)
            ? [...tenants]
            : [];

        if (search.trim()) {
            const searchText = search.toLowerCase();

            result = result.filter((tenant) =>
                String(tenant.id || "")
                    .toLowerCase()
                    .includes(searchText) ||

                tenant.firstName
                    ?.toLowerCase()
                    .includes(searchText) ||

                tenant.lastName
                    ?.toLowerCase()
                    .includes(searchText) ||

                tenant.email
                    ?.toLowerCase()
                    .includes(searchText) ||

                tenant.phone
                    ?.toLowerCase()
                    .includes(searchText) ||

                tenant.propertyName
                    ?.toLowerCase()
                    .includes(searchText)
            );
        }

        if (statusFilter !== "ALL") {
            result = result.filter(
                (tenant) =>
                    tenant.status === statusFilter
            );
        }

        return result;
    }, [tenants, search, statusFilter]);

    if (loading) {
        return (
            <div className="tenants-page">
                <div className="tenants-loading">
                    Loading tenants...
                </div>
            </div>
        );
    }

    return (
        <div className="tenants-page">

            <div className="tenants-header">

                <div>
                    <h1>Tenants</h1>
                    <p>
                        Manage your tenants and their rental information.
                    </p>
                </div>

                <button
                    type="button"
                    className="tenant-create-btn"
                    onClick={() => navigate("/tenants/new")}
                >
                    + Add Tenant
                </button>

            </div>

            {error && (
                <div className="tenant-error">
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={loadTenants}
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="tenant-filters">

                <input
                    type="text"
                    placeholder="Search by name, email, phone, property..."
                    value={search}
                    onChange={(event) =>
                        setSearch(event.target.value)
                    }
                />

                <select
                    value={statusFilter}
                    onChange={(event) =>
                        setStatusFilter(event.target.value)
                    }
                >
                    <option value="ALL">
                        All Status
                    </option>

                    <option value="ACTIVE">
                        Active
                    </option>

                    <option value="INACTIVE">
                        Inactive
                    </option>
                </select>

            </div>

            {!error && filteredTenants.length === 0 && (
                <div className="tenant-empty">
                    <h3>No tenants found</h3>

                    <p>
                        {search || statusFilter !== "ALL"
                            ? "Try changing your search or filter."
                            : "You have not added any tenants yet."}
                    </p>

                    {!search && statusFilter === "ALL" && (
                        <button
                            type="button"
                            onClick={() =>
                                navigate("/tenants/new")
                            }
                        >
                            Add Your First Tenant
                        </button>
                    )}
                </div>
            )}

            {filteredTenants.length > 0 && (
                <div className="tenant-grid">

                    {filteredTenants.map((tenant) => (
                        <div
                            className="tenant-card"
                            key={tenant.id}
                        >

                            <div className="tenant-card-header">

                                <div className="tenant-avatar">
                                    {tenant.firstName
                                        ?.charAt(0)
                                        .toUpperCase() || "T"}
                                </div>

                                <div>
                                    <h3>
                                        {tenant.firstName}{" "}
                                        {tenant.lastName}
                                    </h3>

                                    <span>
                                        Tenant #{tenant.id}
                                    </span>
                                </div>

                            </div>

                            <div className="tenant-card-body">

                                <div className="tenant-info">
                                    <span>Email</span>
                                    <strong>
                                        {tenant.email || "-"}
                                    </strong>
                                </div>

                                <div className="tenant-info">
                                    <span>Phone</span>
                                    <strong>
                                        {tenant.phone || "-"}
                                    </strong>
                                </div>

                                <div className="tenant-info">
                                    <span>Property</span>
                                    <strong>
                                        {tenant.propertyName || "-"}
                                    </strong>
                                </div>

                                <div className="tenant-info">
                                    <span>Status</span>

                                    <span
                                        className={`tenant-status ${
                                            tenant.status
                                                ?.toLowerCase()
                                        }`}
                                    >
                                        {tenant.status || "UNKNOWN"}
                                    </span>
                                </div>

                            </div>

                            <div className="tenant-card-actions">

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            `/tenants/${tenant.id}`
                                        )
                                    }
                                >
                                    View
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            `/tenants/${tenant.id}/edit`
                                        )
                                    }
                                >
                                    Edit
                                </button>

                            </div>

                        </div>
                    ))}

                </div>
            )}

        </div>
    );
};

export default Tenants;