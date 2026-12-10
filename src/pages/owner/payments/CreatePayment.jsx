
import React, {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    CreditCard,
    FileText,
    IndianRupee,
    LoaderCircle,
    RefreshCw,
    Wallet
} from "lucide-react";

import { createPayment } from "../../../services/paymentService";
import { getLeases } from "../../../services/leaseService";

import "./CreatePayment.css";

const INITIAL_FORM = {
    leaseId: "",
    amount: "",
    dueDate: "",
    paymentDate: "",
    paymentMethod: "",
    transactionReference: ""
};

const getErrorMessage = (error, fallback) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback;

const getLeaseList = (response) => {
    const candidates = [
        response?.content,
        response?.data?.content,
        response?.data?.data?.content,
        response?.data,
        response
    ];

    return candidates.find(Array.isArray) || [];
};

const formatCurrency = (value) => {
    const amount = Number(value);

    if (!Number.isFinite(amount)) return "—";

    return amount.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });
};

const formatDate = (value) => {
    if (!value) return "—";

    const parts = String(value).slice(0, 10).split("-");

    if (parts.length !== 3) return value;

    const date = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    );

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const CreatePayment = () => {
    const navigate = useNavigate();

    const [leases, setLeases] = useState([]);
    const [selectedLease, setSelectedLease] = useState(null);

    const [loadingLeases, setLoadingLeases] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState(INITIAL_FORM);

    const requestVersionRef = useRef(0);
    const submittingRef = useRef(false);

    const loadLeases = useCallback(async () => {
        const requestVersion = ++requestVersionRef.current;

        setLoadingLeases(true);
        setError("");

        try {
            const response = await getLeases(0, 100, "ACTIVE");

            if (requestVersion !== requestVersionRef.current) {
                return;
            }

            const activeLeases = getLeaseList(response).filter(
                (lease) =>
                    String(lease?.status || "").toUpperCase() === "ACTIVE"
            );

            setLeases(activeLeases);
        } catch (err) {
            if (requestVersion !== requestVersionRef.current) {
                return;
            }

            setError(
                getErrorMessage(err, "Failed to load active leases.")
            );
            setLeases([]);
        } finally {
            if (requestVersion === requestVersionRef.current) {
                setLoadingLeases(false);
            }
        }
    }, []);

    useEffect(() => {
        loadLeases();

        return () => {
            requestVersionRef.current += 1;
        };
    }, [loadLeases]);

    const handleLeaseChange = (event) => {
        const leaseId = event.target.value;

        const lease = leases.find(
            (item) => String(item.id) === String(leaseId)
        );

        setSelectedLease(lease || null);
        setFormData((previous) => ({
            ...previous,
            leaseId,
            amount: lease ? String(lease.monthlyRent ?? "") : ""
        }));
        setError("");
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setError("");
    };

    const validateForm = () => {
        if (!formData.leaseId) {
            return "Please select an active lease.";
        }

        const amount = Number(formData.amount);

        if (
            formData.amount === "" ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            return "Enter a valid payment amount greater than zero.";
        }

        if (!formData.dueDate) {
            return "Please select the payment due date.";
        }

        if (!formData.paymentDate) {
            return "Please select the date payment was received.";
        }

        if (!formData.paymentMethod) {
            return "Please select a payment method.";
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submittingRef.current) return;

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        submittingRef.current = true;
        setSaving(true);
        setError("");

        try {
            // Keep the existing backend request contract unchanged.
            const paymentData = {
                leaseId: Number(formData.leaseId),
                amount: Number(formData.amount),
                dueDate: formData.dueDate,
                paymentDate: formData.paymentDate,
                paymentMethod: formData.paymentMethod,
                transactionReference:
                    formData.transactionReference.trim() || null
            };

            const response = await createPayment(paymentData);

            if (response?.success === false) {
                throw new Error(
                    response.message || "Failed to record payment."
                );
            }

            navigate("/payments");
        } catch (err) {
            setError(
                getErrorMessage(err, "Failed to record payment.")
            );
        } finally {
            submittingRef.current = false;
            setSaving(false);
        }
    };

    const handleBack = () => {
        if (!saving) {
            navigate("/payments");
        }
    };

    return (
        <main className="create-payment-page">
            <div className="create-payment-container">
                <header className="create-payment-header">
                    <button
                        type="button"
                        className="back-payment-btn"
                        onClick={handleBack}
                        disabled={saving}
                    >
                        <ArrowLeft size={17} />
                        Back to Payments
                    </button>

                    <div className="create-payment-title-row">
                        <div>
                            <span className="create-payment-eyebrow">
                                FINANCIAL MANAGEMENT
                            </span>
                            <h1>Record Payment</h1>
                            <p>
                                Add a rent payment received from a tenant
                                and keep your collection records up to date.
                            </p>
                        </div>

                        <div className="create-payment-title-icon">
                            <Wallet size={25} />
                        </div>
                    </div>
                </header>

                {error && (
                    <div
                        className="create-payment-error"
                        role="alert"
                    >
                        <AlertCircle size={19} />
                        <span>{error}</span>
                    </div>
                )}

                {loadingLeases ? (
                    <section className="create-payment-state-card">
                        <LoaderCircle
                            size={30}
                            className="create-payment-spinner"
                        />
                        <h2>Loading active leases</h2>
                        <p>
                            Retrieving leases available for payment recording.
                        </p>
                    </section>
                ) : leases.length === 0 ? (
                    <section className="create-payment-state-card">
                        <div className="create-payment-state-icon">
                            <FileText size={25} />
                        </div>
                        <h2>No active leases found</h2>
                        <p>
                            An active lease is required before you can
                            record a rent payment.
                        </p>

                        <div className="create-payment-state-actions">
                            <button
                                type="button"
                                className="secondary-payment-btn"
                                onClick={loadLeases}
                            >
                                <RefreshCw size={16} />
                                Retry
                            </button>

                            <button
                                type="button"
                                className="save-payment-btn"
                                onClick={() => navigate("/leases")}
                            >
                                View Leases
                            </button>
                        </div>
                    </section>
                ) : (
                    <form
                        className="create-payment-form-section"
                        onSubmit={handleSubmit}
                        noValidate
                    >
                        <div className="payment-section-header">
                            <div className="payment-section-icon">
                                <CreditCard size={19} />
                            </div>
                            <div>
                                <h2>Payment information</h2>
                                <p>
                                    Select the active lease and enter
                                    the payment details.
                                </p>
                            </div>
                        </div>

                        <div className="payment-form-grid">
                            <div className="payment-form-group full-width">
                                <label htmlFor="leaseId">
                                    Active lease <span>*</span>
                                </label>

                                <select
                                    id="leaseId"
                                    name="leaseId"
                                    value={formData.leaseId}
                                    onChange={handleLeaseChange}
                                    disabled={saving}
                                    required
                                >
                                    <option value="">
                                        Select an active lease
                                    </option>

                                    {leases.map((lease) => (
                                        <option
                                            key={lease.id}
                                            value={lease.id}
                                        >
                                            Lease #{lease.id} —{" "}
                                            {lease.propertyName || "Property"}{" "}
                                            — {lease.tenantName || "Tenant"}{" "}
                                            — {formatCurrency(
                                                lease.monthlyRent
                                            )}
                                        </option>
                                    ))}
                                </select>

                                <small>
                                    Only active leases are available.
                                </small>
                            </div>

                            {selectedLease && (
                                <section className="selected-lease-card full-width">
                                    <div className="selected-lease-header">
                                        <div>
                                            <span className="selected-lease-label">
                                                SELECTED LEASE
                                            </span>
                                            <h3>
                                                Lease #{selectedLease.id}
                                            </h3>
                                        </div>

                                        <span className="selected-lease-status">
                                            {selectedLease.status}
                                        </span>
                                    </div>

                                    <div className="selected-lease-grid">
                                        <div>
                                            <span>Property</span>
                                            <strong>
                                                {selectedLease.propertyName ||
                                                    "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Tenant</span>
                                            <strong>
                                                {selectedLease.tenantName ||
                                                    "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Monthly rent</span>
                                            <strong>
                                                {formatCurrency(
                                                    selectedLease.monthlyRent
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Lease period</span>
                                            <strong>
                                                {formatDate(
                                                    selectedLease.startDate
                                                )}
                                                {" – "}
                                                {formatDate(
                                                    selectedLease.endDate
                                                )}
                                            </strong>
                                        </div>
                                    </div>
                                </section>
                            )}

                            <div className="payment-form-group">
                                <label htmlFor="amount">
                                    Payment amount <span>*</span>
                                </label>

                                <div className="amount-input-wrapper">
                                    <span>₹</span>
                                    <input
                                        type="number"
                                        id="amount"
                                        name="amount"
                                        value={formData.amount}
                                        onChange={handleChange}
                                        min="0.01"
                                        step="0.01"
                                        inputMode="decimal"
                                        placeholder="Enter amount"
                                        disabled={saving}
                                        required
                                    />
                                </div>

                                <small>
                                    Defaults to the selected lease's monthly
                                    rent. You can adjust it if needed.
                                </small>
                            </div>

                            <div className="payment-form-group">
                                <label htmlFor="dueDate">
                                    Due date <span>*</span>
                                </label>

                                <div className="payment-input-icon">
                                    <CalendarDays size={17} />
                                    <input
                                        type="date"
                                        id="dueDate"
                                        name="dueDate"
                                        value={formData.dueDate}
                                        onChange={handleChange}
                                        disabled={saving}
                                        required
                                    />
                                </div>
                                <small>
                                    The date this payment was due.
                                </small>
                            </div>

                            <div className="payment-form-group">
                                <label htmlFor="paymentDate">
                                    Payment received date <span>*</span>
                                </label>

                                <div className="payment-input-icon">
                                    <CalendarDays size={17} />
                                    <input
                                        type="date"
                                        id="paymentDate"
                                        name="paymentDate"
                                        value={formData.paymentDate}
                                        onChange={handleChange}
                                        disabled={saving}
                                        required
                                    />
                                </div>
                                <small>
                                    The actual date the tenant paid.
                                </small>
                            </div>

                            <div className="payment-form-group">
                                <label htmlFor="paymentMethod">
                                    Payment method <span>*</span>
                                </label>

                                <select
                                    id="paymentMethod"
                                    name="paymentMethod"
                                    value={formData.paymentMethod}
                                    onChange={handleChange}
                                    disabled={saving}
                                    required
                                >
                                    <option value="">
                                        Select payment method
                                    </option>
                                    <option value="CASH">Cash</option>
                                    <option value="UPI">UPI</option>
                                    <option value="BANK_TRANSFER">
                                        Bank transfer
                                    </option>
                                    <option value="CARD">Card</option>
                                    <option value="CHEQUE">Cheque</option>
                                </select>
                            </div>

                            <div className="payment-form-group full-width">
                                <label htmlFor="transactionReference">
                                    Transaction reference
                                </label>

                                <input
                                    type="text"
                                    id="transactionReference"
                                    name="transactionReference"
                                    value={formData.transactionReference}
                                    onChange={handleChange}
                                    placeholder="e.g. UPI transaction ID or bank reference"
                                    maxLength={100}
                                    disabled={saving}
                                />

                                <small>
                                    Optional. Recommended for UPI and bank
                                    transfers.
                                </small>
                            </div>
                        </div>

                        <div className="create-payment-note">
                            <AlertCircle size={17} />
                            <p>
                                Make sure the payment details match the
                                amount actually received. A payment date
                                later than the due date is allowed for
                                late collections.
                            </p>
                        </div>

                        <div className="create-payment-actions">
                            <button
                                type="button"
                                className="cancel-payment-btn"
                                onClick={handleBack}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="save-payment-btn"
                                disabled={saving}
                            >
                                {saving ? (
                                    <>
                                        <LoaderCircle
                                            size={17}
                                            className="create-payment-spinner"
                                        />
                                        Recording...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 size={17} />
                                        Record Payment
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </main>
    );
};

export default CreatePayment;
