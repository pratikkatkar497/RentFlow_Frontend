import { useNavigate } from "react-router-dom";
import "./PropertyCard.css";

const PropertyCard = ({ property }) => {
    const navigate = useNavigate();

    const getStatusClass = (status) => {
        switch (status) {
            case "OCCUPIED":
                return "badge-occupied";

            case "AVAILABLE":
                return "badge-available";

            case "MAINTENANCE":
                return "badge-maintenance";

            default:
                return "badge-default";
        }
    };

    return (
        <article className="property-card">

            <div className="property-card-image">
                <div className="property-image-placeholder">
                    🏠
                </div>

                <span
                    className={`property-status ${getStatusClass(
                        property.status
                    )}`}
                >
                    {property.status}
                </span>
            </div>

            <div className="property-card-content">

                <div className="property-card-header">
                    <h3>{property.propertyName}</h3>

                    <span className="property-type">
                        {property.propertyType}
                    </span>
                </div>

                <p className="property-location">
                    {property.city}, {property.state}
                </p>

                <div className="property-details">

                    <span>
                        🛏 {property.bedrooms ?? 0} Beds
                    </span>

                    <span>
                        🛁 {property.bathrooms ?? 0} Baths
                    </span>

                    <span>
                        📐 {property.area ?? 0} sq.ft
                    </span>

                </div>

                <div className="property-rent">
                    <span>Monthly Rent</span>

                    <strong>
                        ₹{Number(
                            property.monthlyRent || 0
                        ).toLocaleString("en-IN")}
                    </strong>
                </div>

                <div className="property-card-actions">

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() =>
                            navigate(`/properties/${property.id}`)
                        }
                    >
                        View
                    </button>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                            navigate(
                                `/properties/${property.id}/edit`
                            )
                        }
                    >
                        Edit
                    </button>

                </div>

            </div>
        </article>
    );
};

export default PropertyCard;