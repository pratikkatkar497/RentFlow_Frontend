import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getOwnerById,
    updateOwner
} from "../../../services/adminOwnerService";
import "./EditOwner.css";

const EditOwner = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [owner, setOwner] = useState(null);

    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        phone: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        loadOwner();
    }, [id]);

    const loadOwner = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getOwnerById(id);

            const data = response?.data || response;

            setOwner(data);

            setFormData({
                firstName: data.firstName || "",
                lastName: data.lastName || "",
                phone: data.phone || ""
            });
        } catch (err) {
            console.error("Failed to load owner:", err);

            setError(
                err?.response?.data?.message ||
                "Failed to load owner details."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const validateForm = () => {
        if (!formData.firstName.trim()) {
            setError("First name is required.");
            return false;
        }

        if (formData.firstName.trim().length > 50) {
            setError("First name must not exceed 50 characters.");
            return false;
        }

        if (!formData.lastName.trim()) {
            setError("Last name is required.");
            return false;
        }

        if (formData.lastName.trim().length > 50) {
            setError("Last name must not exceed 50 characters.");
            return false;
        }

        if (!/^[6-9][0-9]{9}$/.test(formData.phone.trim())) {
            setError(
                "Phone number must be a valid 10-digit Indian mobile number."
            );
            return false;
        }

        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");

        if (!validateForm()) {
            return;
        }

        try {
            setSaving(true);

            await updateOwner(id, {
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                phone: formData.phone.trim()
            });

            navigate(`/admin/owners/${id}`);
        } catch (err) {
            console.error("Failed to update owner:", err);

            setError(
                err?.response?.data?.message ||
                "Failed to update owner."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        navigate(`/admin/owners/${id}`);
    };

    if (loading) {
        return (
            <div className="edit-owner-page">
                <div className="edit-owner-card">
                    <div className="edit-owner-loading">
                        Loading owner details...
                    </div>
                </div>
            </div>
        );
    }

    if (!owner) {
        return (
            <div className="edit-owner-page">
                <div className="edit-owner-card">
                    <div className="edit-owner-error">
                        {error || "Owner not found."}
                    </div>

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={() => navigate("/admin/owners")}
                    >
                        Back to Owners
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="edit-owner-page">

            <div className="edit-owner-header">
                <div>
                    <h1>Edit Owner</h1>
                    <p>
                        Update owner profile information
                    </p>
                </div>

                <button
                    type="button"
                    className="back-button"
                    onClick={handleCancel}
                >
                    ← Back
                </button>
            </div>

            <div className="edit-owner-card">

                <form onSubmit={handleSubmit}>

                    {error && (
                        <div className="edit-owner-error">
                            {error}
                        </div>
                    )}

                    <div className="form-section">
                        <h2>Owner Information</h2>

                        <div className="form-grid">

                            <div className="form-group">
                                <label htmlFor="firstName">
                                    First Name
                                </label>

                                <input
                                    id="firstName"
                                    type="text"
                                    name="firstName"
                                    value={formData.firstName}
                                    onChange={handleChange}
                                    maxLength={50}
                                    disabled={saving}
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="lastName">
                                    Last Name
                                </label>

                                <input
                                    id="lastName"
                                    type="text"
                                    name="lastName"
                                    value={formData.lastName}
                                    onChange={handleChange}
                                    maxLength={50}
                                    disabled={saving}
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="phone">
                                    Phone Number
                                </label>

                                <input
                                    id="phone"
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    maxLength={10}
                                    disabled={saving}
                                />
                            </div>

                        </div>
                    </div>

                    <div className="form-section">
                        <h2>Account Information</h2>

                        <div className="form-grid">

                            <div className="form-group">
                                <label>Email</label>

                                <input
                                    type="email"
                                    value={owner.email || ""}
                                    disabled
                                />

                                <small>
                                    Email cannot be changed.
                                </small>
                            </div>

                            <div className="form-group">
                                <label>Role</label>

                                <input
                                    type="text"
                                    value={owner.role || "OWNER"}
                                    disabled
                                />
                            </div>

                            <div className="form-group">
                                <label>Organization</label>

                                <input
                                    type="text"
                                    value={owner.organizationName || "—"}
                                    disabled
                                />
                            </div>

                        </div>
                    </div>

                    <div className="form-actions">

                        <button
                            type="button"
                            className="secondary-button"
                            onClick={handleCancel}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="primary-button"
                            disabled={saving}
                        >
                            {saving ? "Saving..." : "Save Changes"}
                        </button>

                    </div>

                </form>
            </div>
        </div>
    );
};

export default EditOwner;