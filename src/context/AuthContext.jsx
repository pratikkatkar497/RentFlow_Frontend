import { createContext, useContext, useState } from "react";
import { login as loginApi } from "../services/authService";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem("rentflow_user");
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const login = async (loginData) => {
        const response = await loginApi(loginData);

        const userData = {
            email: response.email,
            role: response.role,
            token: response.token
        };

        localStorage.setItem("rentflow_user", JSON.stringify(userData));

        setUser(userData);

        return userData;
    };

    const logout = () => {
        localStorage.removeItem("rentflow_user");
        setUser(null);
    };

    const isAuthenticated = user !== null;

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
    return useContext(AuthContext);
};