
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertCircle,
    Building2,
    ChevronLeft,
    ChevronRight,
    Plus,
    RefreshCw,
    Search,
    SlidersHorizontal,
    X,
} from "lucide-react";

import PropertyCard from "../../../components/property/PropertyCard";
import {
    getProperties,
    filterProperties,
} from "../../../services/propertyService";

import "./Properties.css";

const PAGE_SIZE = 9;

const INITIAL_FILTERS = {
    search: "",
    city: "",
    state: "",
    propertyType: "",
    status: "",
};

const PROPERTY_TYPES = [
    { value: "APARTMENT", label: "Apartment" },
    { value: "FLAT", label: "Flat" },
    { value: "VILLA", label: "Villa" },
    { value: "HOUSE", label: "House" },
    { value: "OFFICE", label: "Office" },
    { value: "SHOP", label: "Shop" },
    { value: "WAREHOUSE", label: "Warehouse" },
    { value: "PG", label: "PG" },
];

const PROPERTY_STATUSES = [
    { value: "AVAILABLE", label: "Available" },
    { value: "OCCUPIED", label: "Occupied" },
    { value: "MAINTENANCE", label: "Maintenance" },
    { value: "INACTIVE", label: "Inactive" },
];

const Properties = () => {
    const navigate = useNavigate();

    const requestIdRef = useRef(0);

    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(null);

    // Draft filters are edited locally without API requests.
    const [filters, setFilters] = useState({
        ...INITIAL_FILTERS,
    });

    // Only applied filters are used for API requests.
    const [appliedFilters, setAppliedFilters] = useState({
        ...INITIAL_FILTERS,
    });

    const [retryKey, setRetryKey] = useState(0);

    const hasFilters = useMemo(
        () =>
            Object.values(appliedFilters).some(
                (value) => value.trim() !== ""
            ),
        [appliedFilters]
    );

    const hasDraftFilters = useMemo(
        () =>
            Object.values(filters).some(
                (value) => value.trim() !== ""
            ),
        [filters]
    );

    /*
     * Fetch properties only when the page or applied filters change.
     * Request IDs prevent stale responses from updating the UI.
     */
    useEffect(() => {
        let isActive = true;
        const requestId = ++requestIdRef.current;

        const loadProperties = async () => {
            setLoading(true);
            setError("");

            try {
                const params = {
                    ...appliedFilters,
                    page,
                    size: PAGE_SIZE,
                };

                const response = hasFilters
                    ? await filterProperties(params)
                    : await getProperties(params);

                if (
                    !isActive ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }

                const content = Array.isArray(response?.content)
                    ? response.content
                    : [];

                setProperties(content);
                setTotalPages(
                    Math.max(0, Number(response?.totalPages) || 0)
                );

                setTotalElements(
                    response?.totalElements != null
                        ? Number(response.totalElements)
                        : null
                );
            } catch (err) {
                if (
                    !isActive ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }

                console.error("Failed to load properties:", err);

                setProperties([]);
                setTotalPages(0);
                setTotalElements(null);

                setError(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Unable to load properties. Please try again."
                );
            } finally {
                if (
                    isActive &&
                    requestId === requestIdRef.current
                ) {
                    setLoading(false);
                }
            }
        };

        loadProperties();

        return () => {
            isActive = false;
            requestIdRef.current += 1;
        };
    }, [page, appliedFilters, hasFilters, retryKey]);

    /*
     * Update draft filters.
     */
    const handleFilterChange = (event) => {
        const { name, value } = event.target;

        setFilters((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    /*
     * Apply search and filters together.
     */
    const handleApplyFilters = (event) => {
        event.preventDefault();

        setPage(0);
        setAppliedFilters({ ...filters });
    };

    /*
     * Clear both draft and applied filters.
     */
    const handleClearFilters = () => {
        setFilters({ ...INITIAL_FILTERS });
        setAppliedFilters({ ...INITIAL_FILTERS });
        setPage(0);
    };

    /*
     * Retry the failed request.
     */
    const handleRetry = () => {
        setRetryKey((previous) => previous + 1);
    };

    /*
     * Pagination.
     */
    const handlePreviousPage = () => {
        setPage((previous) => Math.max(0, previous - 1));
    };

    const handleNextPage = () => {
        setPage((previous) =>
            Math.min(totalPages - 1, previous + 1)
        );
    };

    /*
     * Navigate to property creation.
     */
    const handleAddProperty = () => {
        navigate("/properties/new");
    };

    return (
        <section className="properties-page">

            {/* Page Header */}
            <header className="properties-header">
                <div className="properties-heading">
                    <div className="properties-heading-icon">
                        <Building2 size={21} />
                    </div>

                    <div>
                        <h1>Properties</h1>
                        <p>
                            Manage your properties and rental units
                            from one place.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className="properties-add-btn"
                    onClick={handleAddProperty}
                >
                    <Plus size={18} />
                    <span>Add Property</span>
                </button>
            </header>

            {/* Property Filters */}
            <form
                className="properties-filter-panel"
                onSubmit={handleApplyFilters}
            >
                <div className="properties-filter-heading">
                    <div>
                        <SlidersHorizontal size={17} />
                        <h2>Find Properties</h2>
                    </div>

                    {hasDraftFilters && (
                        <button
                            type="button"
                            className="properties-clear-btn"
                            onClick={handleClearFilters}
                        >
                            <X size={15} />
                            Clear all
                        </button>
                    )}
                </div>

                <div className="properties-search-row">
                    <div className="properties-search-field">
                        <Search size={18} />

                        <input
                            type="search"
                            name="search"
                            value={filters.search}
                            onChange={handleFilterChange}
                            placeholder="Search by property name or address..."
                            aria-label="Search properties"
                        />

                        {filters.search && (
                            <button
                                type="button"
                                className="properties-search-clear"
                                aria-label="Clear search text"
                                onClick={() =>
                                    setFilters((previous) => ({
                                        ...previous,
                                        search: "",
                                    }))
                                }
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="properties-search-btn"
                        disabled={loading}
                    >
                        <Search size={17} />
                        Search
                    </button>
                </div>

                <div className="properties-filter-grid">
                    <div className="properties-filter-field">
                        <label htmlFor="property-city">City</label>
                        <input
                            id="property-city"
                            type="text"
                            name="city"
                            value={filters.city}
                            onChange={handleFilterChange}
                            placeholder="Enter city"
                        />
                    </div>

                    <div className="properties-filter-field">
                        <label htmlFor="property-state">State</label>
                        <input
                            id="property-state"
                            type="text"
                            name="state"
                            value={filters.state}
                            onChange={handleFilterChange}
                            placeholder="Enter state"
                        />
                    </div>

                    <div className="properties-filter-field">
                        <label htmlFor="property-type">
                            Property Type
                        </label>
                        <select
                            id="property-type"
                            name="propertyType"
                            value={filters.propertyType}
                            onChange={handleFilterChange}
                        >
                            <option value="">All types</option>

                            {PROPERTY_TYPES.map((type) => (
                                <option
                                    key={type.value}
                                    value={type.value}
                                >
                                    {type.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="properties-filter-field">
                        <label htmlFor="property-status">Status</label>
                        <select
                            id="property-status"
                            name="status"
                            value={filters.status}
                            onChange={handleFilterChange}
                        >
                            <option value="">All statuses</option>

                            {PROPERTY_STATUSES.map((status) => (
                                <option
                                    key={status.value}
                                    value={status.value}
                                >
                                    {status.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </form>

            {/* Results Heading */}
            <div className="properties-results-header">
                <div>
                    <h2>
                        {hasFilters
                            ? "Search Results"
                            : "Your Properties"}
                    </h2>

                    {!loading && !error && (
                        <p>
                            {totalElements !== null
                                ? `${totalElements} ${
                                      totalElements === 1
                                          ? "property"
                                          : "properties"
                                  } found`
                                : `${properties.length} ${
                                      properties.length === 1
                                          ? "property"
                                          : "properties"
                                  } displayed`}
                        </p>
                    )}
                </div>

                {!loading && !error && properties.length > 0 && (
                    <span className="properties-page-indicator">
                        Page {page + 1}
                        {totalPages > 0 && ` of ${totalPages}`}
                    </span>
                )}
            </div>

            {/* Loading State */}
            {loading && (
                <div
                    className="properties-grid properties-loading"
                    aria-label="Loading properties"
                    aria-busy="true"
                >
                    {Array.from({ length: 6 }, (_, index) => (
                        <div
                            className="property-skeleton"
                            key={index}
                        >
                            <div className="property-skeleton-image" />
                            <div className="property-skeleton-content">
                                <span />
                                <span />
                                <span />
                                <span />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Error State */}
            {!loading && error && (
                <div className="properties-error" role="alert">
                    <div className="properties-error-icon">
                        <AlertCircle size={25} />
                    </div>

                    <h3>Something went wrong</h3>
                    <p>{error}</p>

                    <button
                        type="button"
                        className="properties-retry-btn"
                        onClick={handleRetry}
                    >
                        <RefreshCw size={16} />
                        Try Again
                    </button>
                </div>
            )}

            {/* Empty State */}
            {!loading && !error && properties.length === 0 && (
                <div className="properties-empty">
                    <div className="properties-empty-icon">
                        <Building2 size={30} />
                    </div>

                    <h3>
                        {hasFilters
                            ? "No matching properties"
                            : "No properties added yet"}
                    </h3>

                    <p>
                        {hasFilters
                            ? "We couldn't find any properties matching your filters. Try changing your search criteria."
                            : "Get started by adding your first property to RentFlow."}
                    </p>

                    {hasFilters ? (
                        <button
                            type="button"
                            className="properties-secondary-btn"
                            onClick={handleClearFilters}
                        >
                            <X size={16} />
                            Clear Filters
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="properties-add-btn"
                            onClick={handleAddProperty}
                        >
                            <Plus size={17} />
                            Add Property
                        </button>
                    )}
                </div>
            )}

            {/* Property Cards */}
            {!loading && !error && properties.length > 0 && (
                <>
                    <div className="properties-grid">
                        {properties.map((property) => (
                            <PropertyCard
                                key={property.id}
                                property={property}
                            />
                        ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <nav
                            className="properties-pagination"
                            aria-label="Property pagination"
                        >
                            <button
                                type="button"
                                className="pagination-button"
                                disabled={page === 0}
                                onClick={handlePreviousPage}
                            >
                                <ChevronLeft size={17} />
                                <span>Previous</span>
                            </button>

                            <span className="pagination-info">
                                Page <strong>{page + 1}</strong> of{" "}
                                <strong>{totalPages}</strong>
                            </span>

                            <button
                                type="button"
                                className="pagination-button"
                                disabled={page >= totalPages - 1}
                                onClick={handleNextPage}
                            >
                                <span>Next</span>
                                <ChevronRight size={17} />
                            </button>
                        </nav>
                    )}
                </>
            )}
        </section>
    );
};

export default Properties;
