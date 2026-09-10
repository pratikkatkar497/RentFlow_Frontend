import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PropertyCard from "../../../components/property/PropertyCard";
import {
    getProperties,
    filterProperties
} from "../../../services/propertyService";
import "./Properties.css";

const Properties = () => {
    const navigate = useNavigate();

    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);

    const [filters, setFilters] = useState({
        search: "",
        city: "",
        state: "",
        propertyType: "",
        status: "",
        minRent: "",
        maxRent: ""
    });

    const hasFilters = Object.values(filters).some(
        (value) => value !== ""
    );

    const loadProperties = async (currentPage = page) => {
        try {
            setLoading(true);
            setError("");

            const response = hasFilters
                ? await filterProperties({
                      ...filters,
                      page: currentPage,
                      size: 9
                  })
                : await getProperties({
                      page: currentPage,
                      size: 9
                  });

            const pageData = response?.data ?? response;

            setProperties(pageData?.content ?? []);
            setTotalPages(pageData?.totalPages ?? 0);
        } catch (err) {
            console.error("Failed to load properties:", err);

            setError(
                err?.response?.data?.message ||
                "Unable to load properties. Please try again."
            );

            setProperties([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProperties(page);
    }, [page]);

    const handleFilterChange = (event) => {
        const { name, value } = event.target;

        setFilters((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSearch = () => {
        setPage(0);
        loadProperties(0);
    };

    const handleClearFilters = () => {
        setFilters({
            search: "",
            city: "",
            state: "",
            propertyType: "",
            status: "",
            minRent: "",
            maxRent: ""
        });

        setPage(0);
    };

    const handlePreviousPage = () => {
        if (page > 0) {
            setPage((previous) => previous - 1);
        }
    };

    const handleNextPage = () => {
        if (page < totalPages - 1) {
            setPage((previous) => previous + 1);
        }
    };

    return (
        <section className="properties-page">

            {/* Header */}
            <div className="properties-header">
                <div>
                    <h1>Properties</h1>
                    <p>Manage your rental properties</p>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => navigate("/properties/new")}
                >
                    + Add Property
                </button>
            </div>

            {/* Filters */}
            <div className="property-filters">

                <div className="filter-search">
                    <input
                        type="text"
                        name="search"
                        value={filters.search}
                        onChange={handleFilterChange}
                        placeholder="Search properties..."
                    />

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleSearch}
                    >
                        Search
                    </button>
                </div>

                <div className="filter-grid">

                    <input
                        type="text"
                        name="city"
                        value={filters.city}
                        onChange={handleFilterChange}
                        placeholder="City"
                    />

                    <input
                        type="text"
                        name="state"
                        value={filters.state}
                        onChange={handleFilterChange}
                        placeholder="State"
                    />

                    <select
                        name="propertyType"
                        value={filters.propertyType}
                        onChange={handleFilterChange}
                    >
                        <option value="">Property Type</option>
                        <option value="APARTMENT">Apartment</option>
<option value="FLAT">Flat</option>
<option value="VILLA">Villa</option>
<option value="HOUSE">House</option>
<option value="OFFICE">Office</option>
<option value="SHOP">Shop</option>
<option value="WAREHOUSE">Warehouse</option>
<option value="PG">PG</option>
                    </select>

                    <select
                        name="status"
                        value={filters.status}
                        onChange={handleFilterChange}
                    >
                        <option value="">Status</option>
                        <option value="AVAILABLE">Available</option>
                        <option value="OCCUPIED">Occupied</option>
                        <option value="MAINTENANCE">Maintenance</option>
                    </select>

                    <input
                        type="number"
                        name="minRent"
                        value={filters.minRent}
                        onChange={handleFilterChange}
                        placeholder="Min rent"
                        min="0"
                    />

                    <input
                        type="number"
                        name="maxRent"
                        value={filters.maxRent}
                        onChange={handleFilterChange}
                        placeholder="Max rent"
                        min="0"
                    />

                </div>

                {hasFilters && (
                    <button
                        type="button"
                        className="clear-filters"
                        onClick={handleClearFilters}
                    >
                        Clear Filters
                    </button>
                )}

            </div>

            {/* Loading */}
            {loading && (
                <div className="properties-loading">
                    <div className="property-skeleton"></div>
                    <div className="property-skeleton"></div>
                    <div className="property-skeleton"></div>
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="properties-error">
                    <h3>Unable to load properties</h3>
                    <p>{error}</p>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => loadProperties(page)}
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Empty */}
            {!loading && !error && properties.length === 0 && (
                <div className="properties-empty">
                    <div className="empty-icon">🏠</div>

                    <h2>
                        {hasFilters
                            ? "No matching properties"
                            : "No properties yet"}
                    </h2>

                    <p>
                        {hasFilters
                            ? "Try changing your search or filters."
                            : "Add your first property to start managing your rentals."}
                    </p>

                    {!hasFilters && (
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => navigate("/properties/new")}
                        >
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
                        <div className="properties-pagination">

                            <button
                                type="button"
                                className="pagination-btn"
                                disabled={page === 0}
                                onClick={handlePreviousPage}
                            >
                                ← Previous
                            </button>

                            <span>
                                Page {page + 1} of {totalPages}
                            </span>

                            <button
                                type="button"
                                className="pagination-btn"
                                disabled={page >= totalPages - 1}
                                onClick={handleNextPage}
                            >
                                Next →
                            </button>

                        </div>
                    )}
                </>
            )}

        </section>
    );
};

export default Properties;