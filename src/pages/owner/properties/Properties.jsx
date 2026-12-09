
import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    Building2,
    Plus,
    Search,
    X,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
} from "lucide-react";

import PropertyCard
    from "../../../components/property/PropertyCard";

import {
    getProperties,
    filterProperties,
} from "../../../services/propertyService";

import "./Properties.css";


const INITIAL_FILTERS = {
    search: "",
    city: "",
    state: "",
    propertyType: "",
    status: "",
};


const Properties = () => {

    const navigate = useNavigate();

    const [properties, setProperties] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [page, setPage] =
        useState(0);

    const [totalPages, setTotalPages] =
        useState(0);

    const [filters, setFilters] =
        useState(INITIAL_FILTERS);


    /*
     * =========================================================
     * CHECK WHETHER FILTERS ARE ACTIVE
     * =========================================================
     */

    const hasFilters =
        Object.values(filters).some(
            (value) =>
                value.trim() !== ""
        );


    /*
     * =========================================================
     * LOAD PROPERTIES
     * =========================================================
     */

    const loadProperties = useCallback(
        async (
            currentPage = 0,
            currentFilters = filters
        ) => {

            try {

                setLoading(true);
                setError("");

                const filtersApplied =
                    Object.values(
                        currentFilters
                    ).some(
                        (value) =>
                            value.trim() !== ""
                    );

                const pageData =
                    filtersApplied
                        ? await filterProperties({
                              ...currentFilters,
                              page: currentPage,
                              size: 9,
                          })
                        : await getProperties({
                              page: currentPage,
                              size: 9,
                          });

                setProperties(
                    pageData?.content ?? []
                );

                setTotalPages(
                    pageData?.totalPages ?? 0
                );

            } catch (err) {

                console.error(
                    "Failed to load properties:",
                    err
                );

                setProperties([]);

                setTotalPages(0);

                setError(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Unable to load properties."
                );

            } finally {

                setLoading(false);
            }
        },
        [filters]
    );


    /*
     * =========================================================
     * INITIAL LOAD
     * =========================================================
     */

    useEffect(() => {

        loadProperties(
            page,
            filters
        );

    }, [
        page,
        filters,
        loadProperties,
    ]);


    /*
     * =========================================================
     * FILTER CHANGE
     * =========================================================
     */

    const handleFilterChange = (
        event
    ) => {

        const {
            name,
            value,
        } = event.target;

        setFilters(
            (previous) => ({
                ...previous,
                [name]: value,
            })
        );
    };


    /*
     * =========================================================
     * SEARCH
     * =========================================================
     */

    const handleSearch = () => {

        setPage(0);

        loadProperties(
            0,
            filters
        );
    };


    /*
     * =========================================================
     * CLEAR FILTERS
     * =========================================================
     */

    const handleClearFilters = () => {

        setFilters(
            INITIAL_FILTERS
        );

        setPage(0);

        loadProperties(
            0,
            INITIAL_FILTERS
        );
    };


    /*
     * =========================================================
     * PAGINATION
     * =========================================================
     */

    const handlePreviousPage = () => {

        if (page > 0) {

            setPage(
                (previous) =>
                    previous - 1
            );
        }
    };


    const handleNextPage = () => {

        if (
            page <
            totalPages - 1
        ) {

            setPage(
                (previous) =>
                    previous + 1
            );
        }
    };


    /*
     * =========================================================
     * RETRY
     * =========================================================
     */

    const handleRetry = () => {

        loadProperties(
            page,
            filters
        );
    };


    /*
     * =========================================================
     * RENDER
     * =========================================================
     */

    return (
        <section className="properties-page">

            {/* =================================================
                HEADER
            ================================================= */}

            <div className="properties-header">

                <div>

                    <h1>
                        Properties
                    </h1>

                    <p>
                        Manage your rental properties
                    </p>

                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                        navigate(
                            "/properties/new"
                        )
                    }
                >
                    <Plus size={18} />
                    Add Property
                </button>

            </div>


            {/* =================================================
                FILTERS
            ================================================= */}

            <div className="property-filters">

                <div className="filter-search">

                    <div className="property-search-wrapper">

                        <Search size={18} />

                        <input
                            type="text"
                            name="search"
                            value={filters.search}
                            onChange={
                                handleFilterChange
                            }
                            onKeyDown={
                                (event) => {

                                    if (
                                        event.key ===
                                        "Enter"
                                    ) {
                                        handleSearch();
                                    }
                                }
                            }
                            placeholder="Search properties..."
                        />

                    </div>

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
                        onChange={
                            handleFilterChange
                        }
                        placeholder="City"
                    />

                    <input
                        type="text"
                        name="state"
                        value={filters.state}
                        onChange={
                            handleFilterChange
                        }
                        placeholder="State"
                    />

                    <select
                        name="propertyType"
                        value={
                            filters.propertyType
                        }
                        onChange={
                            handleFilterChange
                        }
                    >
                        <option value="">
                            Property Type
                        </option>

                        <option value="APARTMENT">
                            Apartment
                        </option>

                        <option value="FLAT">
                            Flat
                        </option>

                        <option value="VILLA">
                            Villa
                        </option>

                        <option value="HOUSE">
                            House
                        </option>

                        <option value="OFFICE">
                            Office
                        </option>

                        <option value="SHOP">
                            Shop
                        </option>

                        <option value="WAREHOUSE">
                            Warehouse
                        </option>

                        <option value="PG">
                            PG
                        </option>

                    </select>


                    <select
                        name="status"
                        value={filters.status}
                        onChange={
                            handleFilterChange
                        }
                    >
                        <option value="">
                            Status
                        </option>

                        <option value="AVAILABLE">
                            Available
                        </option>

                        <option value="OCCUPIED">
                            Occupied
                        </option>

                        <option value="MAINTENANCE">
                            Maintenance
                        </option>

                        <option value="INACTIVE">
                            Inactive
                        </option>

                    </select>

                </div>


                {hasFilters && (
                    <button
                        type="button"
                        className="clear-filters"
                        onClick={
                            handleClearFilters
                        }
                    >
                        <X size={15} />
                        Clear filters
                    </button>
                )}

            </div>


            {/* =================================================
                ERROR
            ================================================= */}

            {error && (
                <div className="properties-error">

                    <AlertCircle size={20} />

                    <div>

                        <strong>
                            Unable to load properties
                        </strong>

                        <p>
                            {error}
                        </p>

                    </div>

                    <button
                        type="button"
                        onClick={handleRetry}
                    >
                        Retry
                    </button>

                </div>
            )}


            {/* =================================================
                LOADING
            ================================================= */}

            {loading && (

                <div className="properties-loading">

                    {Array.from({
                        length: 6,
                    }).map(
                        (_, index) => (
                            <div
                                key={index}
                                className="property-skeleton"
                            />
                        )
                    )}

                </div>
            )}


            {/* =================================================
                EMPTY
            ================================================= */}

            {!loading &&
                !error &&
                properties.length === 0 && (

                    <div className="properties-empty">

                        <div className="empty-icon">
                            <Building2
                                size={30}
                            />
                        </div>

                        <h2>
                            {hasFilters
                                ? "No properties found"
                                : "No properties yet"}
                        </h2>

                        <p>
                            {hasFilters
                                ? "Try changing your search or filters."
                                : "Create your first property to start managing rental units."}
                        </p>

                        {hasFilters ? (
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={
                                    handleClearFilters
                                }
                            >
                                Clear Filters
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={() =>
                                    navigate(
                                        "/properties/new"
                                    )
                                }
                            >
                                <Plus size={18} />
                                Add Property
                            </button>
                        )}

                    </div>
                )}


            {/* =================================================
                PROPERTY GRID
            ================================================= */}

            {!loading &&
                !error &&
                properties.length > 0 && (

                    <>

                        <div className="properties-grid">

                            {properties.map(
                                (property) => (
                                    <PropertyCard
                                        key={
                                            property.id
                                        }
                                        property={
                                            property
                                        }
                                    />
                                )
                            )}

                        </div>


                        {/* =================================================
                            PAGINATION
                        ================================================= */}

                        {totalPages > 1 && (

                            <div className="properties-pagination">

                                <button
                                    type="button"
                                    className="pagination-button"
                                    disabled={
                                        page === 0
                                    }
                                    onClick={
                                        handlePreviousPage
                                    }
                                >
                                    <ChevronLeft
                                        size={17}
                                    />
                                    Previous
                                </button>

                                <span>
                                    Page{" "}
                                    <strong>
                                        {page + 1}
                                    </strong>{" "}
                                    of{" "}
                                    <strong>
                                        {totalPages}
                                    </strong>
                                </span>

                                <button
                                    type="button"
                                    className="pagination-button"
                                    disabled={
                                        page >=
                                        totalPages - 1
                                    }
                                    onClick={
                                        handleNextPage
                                    }
                                >
                                    Next
                                    <ChevronRight
                                        size={17}
                                    />
                                </button>

                            </div>
                        )}

                    </>
                )}

        </section>
    );
};


export default Properties;

