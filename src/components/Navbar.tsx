import { useNavigate } from "react-router-dom";
import { clearTokens } from "../api/client";

interface NavbarProps {
  userName?: string;
}

export default function Navbar({ userName }: NavbarProps) {
  const navigate = useNavigate();

  function handleLogout() {
    clearTokens();
    navigate("/login");
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-16 bg-bg-primary border-b border-border flex items-center px-6">
      <span className="text-white font-semibold text-lg">
        Global Education Network
      </span>
      <div className="ml-auto flex items-center gap-4">
        {userName && (
          <span className="text-text-secondary text-sm">{userName}</span>
        )}
        <button
          onClick={handleLogout}
          className="text-text-secondary hover:text-white text-sm transition-colors duration-200 cursor-pointer"
        >
          Log out
        </button>
      </div>
    </nav>
  );
}
