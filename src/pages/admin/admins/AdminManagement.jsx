
import { useCallback, useEffect, useState } from "react";
import {
    ShieldCheck,
    UserPlus,
    RefreshCw,
    UserCheck,
    UserX,
    Loader2,
    X,
} from "lucide-react";
import {
    createAdmin,
    getAdmins,
    updateAdminStatus,
} from "../../../services/adminManagementService";
import "./AdminManagement.css";

const initialForm = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
};

export default function AdminManagement() {
    const [admins, setAdmins] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [changingId, setChangingId] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadAdmins = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getAdmins();

            if (!response?.success) {
                throw new Error(
                    response?.message || "Unable to load admins."
                );
            }

            setAdmins(
                Array.isArray(response.data) ? response.data : []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to load admins."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAdmins();
    }, [loadAdmins]);

    const handleInputChange = (event) => {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value,
        }));
    };

    const handleCreateAdmin = async (event) => {
        event.preventDefault();

        if (saving) return;

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const response = await createAdmin({
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim().toLowerCase(),
                phone: form.phone.trim(),
                password: form.password,
            });

            if (!response?.success) {
                throw new Error(
                    response?.message || "Unable to create admin."
                );
            }

            setSuccess("Admin account created successfully.");
            setForm(initialForm);
            setShowForm(false);

            await loadAdmins();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to create admin."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = async (admin) => {
        if (changingId !== null) return;

        const action = admin.enabled ? "deactivate" : "activate";

        if (
            !window.confirm(
                `Are you sure you want to ${action} ${admin.email}?`
            )
        ) {
            return;
        }

        try {
            setChangingId(admin.id);
            setError("");
            setSuccess("");

            const response = await updateAdminStatus(
                admin.id,
                !admin.enabled
            );

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    "Unable to update admin status."
                );
            }

            setAdmins((current) =>
                current.map((item) =>
                    item.id === admin.id
                        ? { ...item, enabled: !admin.enabled }
                        : item
                )
            );

            setSuccess(
                `Admin account ${admin.enabled ? "deactivated" : "activated"} successfully.`
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to update admin status."
            );
        } finally {
            setChangingId(null);
        }
    };

    const activeCount = admins.filter(
        (admin) => admin.enabled
    ).length;

    const inactiveCount = admins.length - activeCount;

    return (
        <main className="admin-management-page">
            <header className="admin-management-header">
                <div>
                    <span className="admin-management-eyebrow">
                        PLATFORM CONTROL
                    </span>
                    <h1>Admin Management</h1>
                    <p>
                        Create administrator accounts and manage their
                        access to RentFlow.
                    </p>
                </div>

                <div className="admin-management-header-actions">
                    <button
                        type="button"
                        className="am-button am-button-secondary"
                        onClick={loadAdmins}
                        disabled={loading}
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="am-button am-button-primary"
                        onClick={() => {
                            setShowForm((current) => !current);
                            setError("");
                            setSuccess("");
                        }}
                    >
                        {showForm ? <X size={17} /> : <UserPlus size={17} />}
                        {showForm ? "Cancel" : "Create Admin"}
                    </button>
                </div>
            </header>

            {error && (
                <div className="am-alert am-alert-error" role="alert">
                    {error}
                    <button
                        type="button"
                        aria-label="Dismiss error"
                        onClick={() => setError("")}
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {success && (
                <div className="am-alert am-alert-success" role="status">
                    {success}
                    <button
                        type="button"
                        aria-label="Dismiss message"
                        onClick={() => setSuccess("")}
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            <section className="am-stats">
                <article className="am-stat-card">
                    <span className="am-stat-icon">
                        <ShieldCheck size={20} />
                    </span>
                    <div>
                        <span>Total admins</span>
                        <strong>{admins.length}</strong>
                    </div>
                </article>

                <article className="am-stat-card">
                    <span className="am-stat-icon am-stat-active">
                        <UserCheck size={20} />
                    </span>
                    <div>
                        <span>Active admins</span>
                        <strong>{activeCount}</strong>
                    </div>
                </article>

                <article className="am-stat-card">
                    <span className="am-stat-icon am-stat-inactive">
                        <UserX size={20} />
                    </span>
                    <div>
                        <span>Inactive admins</span>
                        <strong>{inactiveCount}</strong>
                    </div>
                </article>
            </section>

            {showForm && (
                <section className="am-panel">
                    <div className="am-panel-heading">
                        <div>
                            <h2>Create administrator</h2>
                            <p>
                                The new account will receive the ADMIN role.
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleCreateAdmin}>
                        <div className="am-form-grid">
                            <label>
                                First name
                                <input
                                    name="firstName"
                                    value={form.firstName}
                                    onChange={handleInputChange}
                                    maxLength={50}
                                    autoComplete="given-name"
                                    required
                                />
                            </label>

                            <label>
                                Last name
                                <input
                                    name="lastName"
                                    value={form.lastName}
                                    onChange={handleInputChange}
                                    maxLength={50}
                                    autoComplete="family-name"
                                    required
                                />
                            </label>

                            <label>
                                Email address
                                <input
                                    type="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleInputChange}
                                    maxLength={100}
                                    autoComplete="email"
                                    required
                                />
                            </label>

                            <label>
                                Phone number
                                <input
                                    type="tel"
                                    name="phone"
                                    value={form.phone}
                                    onChange={handleInputChange}
                                    inputMode="numeric"
                                    pattern="[6-9][0-9]{9}"
                                    maxLength={10}
                                    title="Enter a valid 10-digit Indian mobile number."
                                    autoComplete="tel"
                                    required
                                />
                            </label>

                            <label className="am-full-width">
                                Temporary password
                                <input
                                    type="password"
                                    name="password"
                                    value={form.password}
                                    onChange={handleInputChange}
                                    minLength={8}
                                    maxLength={72}
                                    autoComplete="new-password"
                                    required
                                />
                                <small>
                                    Use at least 8 characters. Share credentials
                                    securely with the new administrator.
                                </small>
                            </label>
                        </div>

                        <div className="am-form-actions">
                            <button
                                type="button"
                                className="am-button am-button-secondary"
                                onClick={() => {
                                    setShowForm(false);
                                    setForm(initialForm);
                                }}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="am-button am-button-primary"
                                disabled={saving}
                            >
                                {saving ? (
                                    <>
                                        <Loader2
                                            size={16}
                                            className="am-spin"
                                        />
                                        Creating…
                                    </>
                                ) : (
                                    <>
                                        <UserPlus size={16} />
                                        Create Admin
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <section className="am-panel">
                <div className="am-panel-heading">
                    <div>
                        <h2>Administrators</h2>
                        <p>
                            Only accounts with the ADMIN role are listed here.
                        </p>
                    </div>
                    <span className="am-count">{admins.length} total</span>
                </div>

                {loading ? (
                    <div className="am-empty">
                        <Loader2 size={25} className="am-spin" />
                        <p>Loading administrators…</p>
                    </div>
                ) : admins.length === 0 ? (
                    <div className="am-empty">
                        <ShieldCheck size={34} />
                        <h3>No administrators yet</h3>
                        <p>
                            Create an admin account to delegate platform
                            administration.
                        </p>
                        <button
                            type="button"
                            className="am-button am-button-primary"
                            onClick={() => setShowForm(true)}
                        >
                            <UserPlus size={16} />
                            Create first admin
                        </button>
                    </div>
                ) : (
                    <div className="am-table-wrapper">
                        <table className="am-table">
                            <thead>
                                <tr>
                                    <th>Administrator</th>
                                    <th>Phone</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th>Created</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {admins.map((admin) => (
                                    <tr key={admin.id}>
                                        <td>
                                            <div className="am-person">
                                                <span className="am-avatar">
                                                    {(
                                                        admin.firstName?.[0] ||
                                                        admin.email?.[0] ||
                                                        "A"
                                                    ).toUpperCase()}
                                                </span>
                                                <div>
                                                    <strong>
                                                        {`${admin.firstName || ""} ${admin.lastName || ""}`.trim() ||
                                                            "Administrator"}
                                                    </strong>
                                                    <span>{admin.email}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>{admin.phone || "—"}</td>
                                        <td>
                                            <span className="am-role">
                                                {admin.role || "ADMIN"}
                                            </span>
                                        </td>
                                        <td>
                                            <span
                                                className={`am-status ${
                                                    admin.enabled
                                                        ? "is-active"
                                                        : "is-inactive"
                                                }`}
                                            >
                                                {admin.enabled
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>
                                        <td>
                                            {admin.createdAt
                                                ? new Date(
                                                      admin.createdAt
                                                  ).toLocaleDateString("en-IN", {
                                                      day: "2-digit",
                                                      month: "short",
                                                      year: "numeric",
                                                  })
                                                : "—"}
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className={`am-button am-action-button ${
                                                    admin.enabled
                                                        ? "am-deactivate"
                                                        : "am-activate"
                                                }`}
                                                onClick={() =>
                                                    handleToggleStatus(admin)
                                                }
                                                disabled={
                                                    changingId !== null
                                                }
                                            >
                                                {changingId === admin.id ? (
                                                    <Loader2
                                                        size={15}
                                                        className="am-spin"
                                                    />
                                                ) : admin.enabled ? (
                                                    <UserX size={15} />
                                                ) : (
                                                    <UserCheck size={15} />
                                                )}
                                                {admin.enabled
                                                    ? "Deactivate"
                                                    : "Activate"}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}
