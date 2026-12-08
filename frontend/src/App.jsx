import { Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "./pages/Dashboard.jsx";
import NewAsset from "./pages/NewAsset.jsx";
import AssetDetail from "./pages/AssetDetail.jsx";
import EditAsset from "./pages/EditAsset.jsx";
import Login from "./pages/Login.jsx";

function RequireAuth({ children }) {
  const token = localStorage.getItem("token");
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <div className="min-h-screen">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/new"
          element={
            <RequireAuth>
              <NewAsset />
            </RequireAuth>
          }
        />
        <Route
          path="/assets/:assetId"
          element={
            <RequireAuth>
              <AssetDetail />
            </RequireAuth>
          }
        />
        <Route
          path="/assets/:assetId/edit"
          element={
            <RequireAuth>
              <EditAsset />
            </RequireAuth>
          }
        />
      </Routes>
    </div>
  );
}
