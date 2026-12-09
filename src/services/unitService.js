
import api from "./api";


/*
 * =========================================================
 * UNWRAP RENTFLOW API RESPONSE
 * =========================================================
 */

const unwrapResponse = (response) => {

    return (
        response?.data?.data ??
        response?.data ??
        response
    );
};


/*
 * =========================================================
 * GET UNITS BY PROPERTY
 * =========================================================
 */

export const getUnitsByProperty = async (
    propertyId
) => {

    if (
        !propertyId ||
        propertyId === "undefined"
    ) {
        throw new Error(
            "Property ID is required."
        );
    }

    const response =
        await api.get(
            `/properties/${propertyId}/units`
        );

    return unwrapResponse(response);
};


/*
 * =========================================================
 * GET UNIT BY ID
 * =========================================================
 */

export const getUnitById = async (
    unitId
) => {

    if (
        !unitId ||
        unitId === "undefined"
    ) {
        throw new Error(
            "Unit ID is required."
        );
    }

    const response =
        await api.get(
            `/units/${unitId}`
        );

    return unwrapResponse(response);
};


/*
 * =========================================================
 * CREATE UNIT
 * =========================================================
 */

export const createUnit = async (
    propertyId,
    unitData
) => {

    if (
        !propertyId ||
        propertyId === "undefined"
    ) {
        throw new Error(
            "Property ID is required."
        );
    }

    const response =
        await api.post(
            `/properties/${propertyId}/units`,
            unitData
        );

    return unwrapResponse(response);
};


/*
 * =========================================================
 * UPDATE UNIT
 * =========================================================
 */

export const updateUnit = async (
    unitId,
    unitData
) => {

    if (
        !unitId ||
        unitId === "undefined"
    ) {
        throw new Error(
            "Unit ID is required."
        );
    }

    const response =
        await api.put(
            `/units/${unitId}`,
            unitData
        );

    return unwrapResponse(response);
};

