// ramka stron logowania, rejestracji, resetu hasla itp.
// children = zawartosc miedzy <AuthCard> a </AuthCard>
export default function AuthCard({ title, children }) {
  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h2 className="login-title">{title}</h2>
        </div>

        {children}
      </div>
    </div>
  );
}
