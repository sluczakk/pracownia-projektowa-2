import { NavLink } from "react-router-dom";

// NavLink sam dodaje klase "active" do linku aktualnej strony
export default function Navbar({ user, onLogout }) {
  return (
    <nav className="navbar">
      <div className="nav-left">
        <h1 className="logo">Tester umiejętności programowania</h1>
        <NavLink to="/" className="nav-link">Piaskownica</NavLink>
        <NavLink to="/exercises" className="nav-link">Zadania</NavLink>
        <NavLink to="/users" className="nav-link">Użytkownicy</NavLink>
        {user && <NavLink to="/profile" className="nav-link">Profil</NavLink>}
      </div>

      <div className="nav-right">
        {user ? (
          <div className="user-section">
            <span className="user-email">Zalogowany jako {user.email}</span>
            <button className="logout-btn" onClick={onLogout}>
              Wyloguj
            </button>
          </div>
        ) : (
          <NavLink to="/login" className="login-btn">Login</NavLink>
        )}
      </div>
    </nav>
  );
}
