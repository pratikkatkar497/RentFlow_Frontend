
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import "./AppShell.css";
import "./ResponsiveLayout.css";

const AppShell = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const location = useLocation();

    // Close the mobile menu after navigation.
    useEffect(() => {
        setMobileMenuOpen(false);
    }, [location.pathname]);

    // Close menu with Escape and prevent background scrolling.
    useEffect(() => {
        if (!mobileMenuOpen) return;

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setMobileMenuOpen(false);
            }
        };

        document.addEventListener("keydown", handleEscape);
        document.body.classList.add("mobile-menu-open");

        return () => {
            document.removeEventListener("keydown", handleEscape);
            document.body.classList.remove("mobile-menu-open");
        };
    }, [mobileMenuOpen]);

    return (
        <div className="app-shell">
            <Sidebar
                mobileMenuOpen={mobileMenuOpen}
                onNavigate={() => setMobileMenuOpen(false)}
            />

            {mobileMenuOpen && (
                <button
                    type="button"
                    className="sidebar-backdrop"
                    aria-label="Close navigation menu"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            <div className="app-main">
                <Header
                    onMenuClick={() =>
                        setMobileMenuOpen((open) => !open)
                    }
                />

                <main className="app-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default AppShell;
