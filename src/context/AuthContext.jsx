import {
    createContext,
    useContext,
    useState
} from "react";

import { login as loginApi } from "../services/authService";

const AuthContext = createContext(null);

const STORAGE_KEY = "rentflow_user";

/**
 * Safely read the authenticated user from localStorage.
 *
 * A corrupted localStorage value should never crash
 * the entire React application.
 */
const getStoredUser = () => {

    try {

        const savedUser =
            localStorage.getItem(STORAGE_KEY);

        if (!savedUser) {
            return null;
        }

        const parsedUser =
            JSON.parse(savedUser);

        if (
            !parsedUser ||
            typeof parsedUser !== "object" ||
            !parsedUser.token ||
            !parsedUser.email ||
            !parsedUser.role
        ) {
            localStorage.removeItem(STORAGE_KEY);
            return null;
        }

        return parsedUser;

    } catch (error) {

        localStorage.removeItem(STORAGE_KEY);

        return null;
    }
};

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(
        getStoredUser
    );

    /**
     * Login user.
     */
    const login = async (loginData) => {

        const response =
            await loginApi(loginData);

        const userData = {

            email: response.email,

            role: response.role,

            token: response.token
        };

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(userData)
        );

        setUser(userData);

        return userData;
    };

    /**
     * Logout user.
     */
    const logout = () => {

        localStorage.removeItem(
            STORAGE_KEY
        );

        setUser(null);
    };

    const isAuthenticated =
        Boolean(user?.token);

    return (
        <AuthContext.Provider
            value={{
                user,
                login,
                logout,
                isAuthenticated
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {

    const context =
        useContext(AuthContext);

    if (!context) {

        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
};