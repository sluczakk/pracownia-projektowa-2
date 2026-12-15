import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Playground from "./pages/Playground";
import ExerciseList from "./pages/ExerciseList";
import ExerciseDetails from "./pages/ExerciseDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Profile from "./pages/Profile";
import Users from "./pages/Users";
import UserProfile from "./pages/UserProfile";

import { isLoggedIn, fetchCurrentUser, removeToken } from "./api/auth";

function App() {
  // zalogowany uzytkownik ({ id, email }) albo null
  const [user, setUser] = useState(null);

  // po otwarciu strony sprawdzamy, czy zapisany token jest jeszcze wazny
  useEffect(() => {
    if (!isLoggedIn()) return;

    fetchCurrentUser()
      .then((data) => setUser(data.user))
      .catch(() => removeToken()); // token wygasl albo zostal uniewazniony
  }, []);

  function handleLogout() {
    removeToken();
    // przeladowanie czysci stan wszystkich stron (np. rozwiazania zadan zalogowanego uzytkownika)
    window.location.reload();
  }

  return (
    <BrowserRouter>
      <div className="app">
        <Navbar user={user} onLogout={handleLogout} />

        <Routes>
          <Route path="/" element={<Playground />} />
          <Route path="/exercises" element={<ExerciseList />} />
          <Route path="/exercises/:id" element={<ExerciseDetails />} />
          <Route path="/login" element={<Login setUser={setUser} />} />
          <Route path="/register" element={<Register setUser={setUser} />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword setUser={setUser} />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/users" element={<Users />} />
          <Route path="/users/:id" element={<UserProfile />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
