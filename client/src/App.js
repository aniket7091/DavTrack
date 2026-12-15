import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { AuthProvider, useAuth } from "./context/Auth";
import Layout from "./components/Layout";
import SignIn from "./pages/SignIn";
import Dashboard from "./pages/Dashboard";
import Issues from "./pages/Issues";
import Issue from "./pages/Issue";
import IssueForm from "./pages/IssueForm";
import "./App.css";

export function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      {user ? (
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="issues" element={<Issues />} />
          <Route path="issues/new" element={<IssueForm />} />
          <Route path="issues/:id" element={<Issue />} />
          <Route path="issues/:id/edit" element={<Issue key="edit" edit />} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Route>
      ) : (
        <>
          <Route path="login" element={<SignIn key="login" />} />
          <Route path="register" element={<SignIn key="register" register />} />
          <Route path="*" element={<Navigate replace to="/login" />} />
        </>
      )}
    </Routes>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
