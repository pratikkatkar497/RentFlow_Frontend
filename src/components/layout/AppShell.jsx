import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import "./AppShell.css";

const AppShell = () => {
    return (
        <div className="app-shell">

            <Sidebar />

            <div className="app-main">

                <Header />

                <main className="app-content">
                    <Outlet />
                </main>

            </div>

        </div>
    );
};

export default AppShell;