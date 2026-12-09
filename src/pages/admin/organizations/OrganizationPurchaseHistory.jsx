
import { useCallback, useEffect, useState } from "react";
import {
    Download,
    FileSpreadsheet,
    FileText,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Receipt,
} from "lucide-react";

import { getSubscriptionPurchaseHistory } from "../../../services/adminService";

import "./OrganizationPurchaseHistory.css";

const PAGE_SIZE = 10;
const EXPORT_PAGE_SIZE = 100;

const COLUMNS = [
    { header: "Purchase ID", key: "paymentOrderId" },
    { header: "Owner Name", key: "ownerName" },
    { header: "Owner Email", key: "ownerEmail" },
    { header: "Organization ID", key: "organizationId" },
    { header: "Organization", key: "organizationName" },
    { header: "Plan", key: "planName" },
    { header: "Amount", key: "amount" },
    { header: "Currency", key: "currency" },
    { header: "Status", key: "status" },
    { header: "Razorpay Order ID", key: "razorpayOrderId" },
    { header: "Razorpay Payment ID", key: "razorpayPaymentId" },
    { header: "Purchase Date", key: "createdAt" },
    { header: "Paid Date", key: "paidAt" },
];

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const formatCurrency = (amount, currency) => {
    if (amount === null || amount === undefined) return "—";

    try {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: currency || "INR",
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        return `${currency || "INR"} ${amount}`;
    }
};

const getStatusClass = (status) => {
    switch (String(status || "").toUpperCase()) {
        case "PAID":
        case "SUCCESS":
        case "COMPLETED":
            return "paid";

        case "CREATED":
        case "PENDING":
            return "pending";

        case "FAILED":
        case "CANCELLED":
        case "EXPIRED":
            return "failed";

        default:
            return "unknown";
    }
};

const getErrorMessage = (error) => {
    return (
        error?.response?.data?.message ||
        error?.message ||
        "Unable to process subscription purchase history."
    );
};

const escapeCsvValue = (value) => {
    let text = value === null || value === undefined
        ? ""
        : String(value);

    // Prevent spreadsheet formula injection.
    if (/^[=+\-@\t\r]/.test(text)) {
        text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
};

const getExportRows = (purchases) => {
    return purchases.map((purchase) => ({
        paymentOrderId: purchase.paymentOrderId ?? "",
        ownerName: purchase.ownerName || "",
        ownerEmail: purchase.ownerEmail || "",
        organizationId: purchase.organizationId ?? "",
        organizationName: purchase.organizationName || "",
        planName: purchase.planName || "",
        amount: purchase.amount ?? "",
        currency: purchase.currency || "",
        status: purchase.status || "",
        razorpayOrderId: purchase.razorpayOrderId || "",
        razorpayPaymentId: purchase.razorpayPaymentId || "",
        createdAt: purchase.createdAt
            ? formatDate(purchase.createdAt)
            : "",
        paidAt: purchase.paidAt
            ? formatDate(purchase.paidAt)
            : "",
    }));
};

const downloadBlob = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);
};

const OrganizationPurchaseHistory = ({
    organizationId,
    organizationName,
}) => {
    const [purchases, setPurchases] = useState([]);
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState("");

    const safeOrganizationName = (
        organizationName || `organization-${organizationId}`
    )
        .trim()
        .replace(/[^a-zA-Z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "");

    const fetchPurchases = useCallback(
        async (isRefresh = false) => {
            if (!organizationId) {
                setError("Organization ID is missing.");
                setLoading(false);
                return;
            }

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            try {
                const response = await getSubscriptionPurchaseHistory({
                    page: currentPage,
                    size: PAGE_SIZE,
                    organizationId,
                });

                if (!response?.success || !response?.data) {
                    throw new Error(
                        response?.message ||
                            "Unable to load purchase history."
                    );
                }

                const result = response.data;
                const records = Array.isArray(result.content)
                    ? result.content
                    : [];

                // Never display records belonging to another organization.
                const hasForeignRecord = records.some(
                    (record) =>
                        String(record.organizationId) !==
                        String(organizationId)
                );

                if (hasForeignRecord) {
                    throw new Error(
                        "The API returned purchase records belonging to another organization. Please verify the organization filter."
                    );
                }

                setPurchases(records);
                setTotalPages(result.totalPages || 0);
                setTotalElements(result.totalElements || 0);
            } catch (err) {
                console.error(
                    "Organization purchase history error:",
                    err
                );

                setPurchases([]);
                setTotalPages(0);
                setTotalElements(0);
                setError(getErrorMessage(err));
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [organizationId, currentPage]
    );

    useEffect(() => {
        fetchPurchases();
    }, [fetchPurchases]);

    const fetchAllOrganizationPurchases = async () => {
        const firstResponse = await getSubscriptionPurchaseHistory({
            page: 0,
            size: EXPORT_PAGE_SIZE,
            organizationId,
        });

        if (!firstResponse?.success || !firstResponse?.data) {
            throw new Error(
                firstResponse?.message ||
                    "Unable to retrieve export records."
            );
        }

        const firstPage = firstResponse.data;
        let allRecords = Array.isArray(firstPage.content)
            ? [...firstPage.content]
            : [];

        const pages = Number(firstPage.totalPages || 0);

        for (let page = 1; page < pages; page += 1) {
            const response = await getSubscriptionPurchaseHistory({
                page,
                size: EXPORT_PAGE_SIZE,
                organizationId,
            });

            if (!response?.success || !response?.data) {
                throw new Error(
                    response?.message ||
                        `Unable to retrieve export page ${page + 1}.`
                );
            }

            const pageRecords = Array.isArray(response.data.content)
                ? response.data.content
                : [];

            allRecords = allRecords.concat(pageRecords);
        }

        // Strict organization verification before downloading.
        const hasForeignRecord = allRecords.some(
            (record) =>
                String(record.organizationId) !== String(organizationId)
        );

        if (hasForeignRecord) {
            throw new Error(
                "Export stopped: the API returned records from another organization. Verify the backend organizationId filter."
            );
        }

        return allRecords;
    };

    const handleExportCsv = async () => {
        if (exporting) return;

        setExporting(true);
        setError("");

        try {
            const allRecords = await fetchAllOrganizationPurchases();

            if (allRecords.length === 0) {
                throw new Error("There are no purchase records to export.");
            }

            const headers = COLUMNS.map((column) =>
                escapeCsvValue(column.header)
            );

            const rows = getExportRows(allRecords).map((record) =>
                COLUMNS.map((column) =>
                    escapeCsvValue(record[column.key])
                ).join(",")
            );

            const csv = [
                headers.join(","),
                ...rows,
            ].join("\r\n");

            const blob = new Blob(
                ["\uFEFF", csv],
                { type: "text/csv;charset=utf-8;" }
            );

            downloadBlob(
                blob,
                `${safeOrganizationName}-subscription-purchases.csv`
            );
        } catch (err) {
            console.error("CSV export error:", err);
            setError(getErrorMessage(err));
        } finally {
            setExporting(false);
        }
    };

    const handleExportExcel = async () => {
        if (exporting) return;

        setExporting(true);
        setError("");

        try {
            const allRecords = await fetchAllOrganizationPurchases();

            if (allRecords.length === 0) {
                throw new Error("There are no purchase records to export.");
            }

            const ExcelJS = await import("exceljs");
            const workbook = new ExcelJS.Workbook();

            workbook.creator = "RentFlow";
            workbook.created = new Date();

            const worksheet = workbook.addWorksheet(
                "Subscription Purchases"
            );

            worksheet.columns = [
                { header: "Purchase ID", key: "paymentOrderId", width: 15 },
                { header: "Owner Name", key: "ownerName", width: 24 },
                { header: "Owner Email", key: "ownerEmail", width: 30 },
                { header: "Organization ID", key: "organizationId", width: 18 },
                { header: "Organization", key: "organizationName", width: 28 },
                { header: "Plan", key: "planName", width: 18 },
                { header: "Amount", key: "amount", width: 16 },
                { header: "Currency", key: "currency", width: 12 },
                { header: "Status", key: "status", width: 16 },
                { header: "Razorpay Order ID", key: "razorpayOrderId", width: 32 },
                { header: "Razorpay Payment ID", key: "razorpayPaymentId", width: 32 },
                { header: "Purchase Date", key: "createdAt", width: 24 },
                { header: "Paid Date", key: "paidAt", width: 24 },
            ];

            const headerRow = worksheet.getRow(1);
            headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
            headerRow.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FF243B53" },
            };

            allRecords.forEach((purchase) => {
                worksheet.addRow({
                    paymentOrderId: purchase.paymentOrderId ?? "",
                    ownerName: purchase.ownerName || "",
                    ownerEmail: purchase.ownerEmail || "",
                    organizationId: purchase.organizationId ?? "",
                    organizationName: purchase.organizationName || "",
                    planName: purchase.planName || "",
                    amount: purchase.amount ?? "",
                    currency: purchase.currency || "",
                    status: purchase.status || "",
                    razorpayOrderId: purchase.razorpayOrderId || "",
                    razorpayPaymentId: purchase.razorpayPaymentId || "",
                    createdAt: purchase.createdAt
                        ? formatDate(purchase.createdAt)
                        : "",
                    paidAt: purchase.paidAt
                        ? formatDate(purchase.paidAt)
                        : "",
                });
            });

            worksheet.views = [{ state: "frozen", ySplit: 1 }];
            worksheet.autoFilter = {
                from: "A1",
                to: "M1",
            };

            const buffer = await workbook.xlsx.writeBuffer();

            const blob = new Blob(
                [buffer],
                {
                    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                }
            );

            downloadBlob(
                blob,
                `${safeOrganizationName}-subscription-purchases.xlsx`
            );
        } catch (err) {
            console.error("Excel export error:", err);
            setError(getErrorMessage(err));
        } finally {
            setExporting(false);
        }
    };

    const handlePreviousPage = () => {
        setCurrentPage((page) => Math.max(page - 1, 0));
    };

    const handleNextPage = () => {
        setCurrentPage((page) =>
            Math.min(page + 1, totalPages - 1)
        );
    };

    return (
        <section className="org-purchase-history">
            <div className="org-purchase-header">
                <div>
                    <div className="org-purchase-title">
                        <Receipt size={22} />
                        <h2>Subscription Purchase History</h2>
                    </div>

                    <p>
                        Purchase transactions for this organization only.
                    </p>
                </div>

                <div className="org-purchase-actions">
                    <button
                        type="button"
                        className="org-purchase-export csv"
                        onClick={handleExportCsv}
                        disabled={exporting || loading}
                    >
                        <FileText size={16} />
                        Export CSV
                    </button>

                    <button
                        type="button"
                        className="org-purchase-export excel"
                        onClick={handleExportExcel}
                        disabled={exporting || loading}
                    >
                        <FileSpreadsheet size={16} />
                        Export Excel
                    </button>

                    <button
                        type="button"
                        className="org-purchase-refresh"
                        onClick={() => fetchPurchases(true)}
                        disabled={loading || refreshing}
                        title="Refresh purchase history"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "org-purchase-spin" : ""}
                        />
                    </button>
                </div>
            </div>

            <div className="org-purchase-summary">
                <div>
                    <span>Total Transactions</span>
                    <strong>{totalElements.toLocaleString("en-IN")}</strong>
                </div>

                <div>
                    <span>Records on This Page</span>
                    <strong>{purchases.length}</strong>
                </div>
            </div>

            {error && (
                <div className="org-purchase-error">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="org-purchase-state">
                    <RefreshCw size={22} className="org-purchase-spin" />
                    <p>Loading purchase history...</p>
                </div>
            ) : purchases.length === 0 ? (
                <div className="org-purchase-state">
                    <Receipt size={30} />
                    <h3>No purchase history found</h3>
                    <p>
                        This organization has no subscription purchase
                        transactions.
                    </p>
                </div>
            ) : (
                <>
                    <div className="org-purchase-table-wrapper">
                        <table className="org-purchase-table">
                            <thead>
                                <tr>
                                    <th>Purchase ID</th>
                                    <th>Plan</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                    <th>Order ID</th>
                                    <th>Purchase Date</th>
                                    <th>Paid Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {purchases.map((purchase) => (
                                    <tr key={purchase.paymentOrderId}>
                                        <td>
                                            #{purchase.paymentOrderId}
                                        </td>

                                        <td>
                                            <strong>
                                                {purchase.planName || "—"}
                                            </strong>
                                        </td>

                                        <td>
                                            {formatCurrency(
                                                purchase.amount,
                                                purchase.currency
                                            )}
                                        </td>

                                        <td>
                                            <span
                                                className={`org-purchase-status ${getStatusClass(
                                                    purchase.status
                                                )}`}
                                            >
                                                {purchase.status || "UNKNOWN"}
                                            </span>
                                        </td>

                                        <td className="org-purchase-id">
                                            {purchase.razorpayOrderId || "—"}
                                        </td>

                                        <td>
                                            {formatDate(purchase.createdAt)}
                                        </td>

                                        <td>
                                            {formatDate(purchase.paidAt)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="org-purchase-pagination">
                        <span>
                            Showing {currentPage * PAGE_SIZE + 1}
                            {" - "}
                            {currentPage * PAGE_SIZE + purchases.length}
                            {" of "}
                            {totalElements} transactions
                        </span>

                        <div>
                            <button
                                type="button"
                                onClick={handlePreviousPage}
                                disabled={currentPage === 0}
                                aria-label="Previous page"
                            >
                                <ChevronLeft size={17} />
                            </button>

                            <span>
                                Page {totalPages === 0 ? 0 : currentPage + 1}
                                {" of "}
                                {totalPages}
                            </span>

                            <button
                                type="button"
                                onClick={handleNextPage}
                                disabled={
                                    totalPages === 0 ||
                                    currentPage >= totalPages - 1
                                }
                                aria-label="Next page"
                            >
                                <ChevronRight size={17} />
                            </button>
                        </div>
                    </div>
                </>
            )}

            {exporting && (
                <div className="org-purchase-exporting">
                    <Download size={15} />
                    Preparing organization purchase export...
                </div>
            )}
        </section>
    );
};

export default OrganizationPurchaseHistory;
