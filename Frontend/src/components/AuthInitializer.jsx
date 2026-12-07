import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { loginSuccess, logout } from "../redux/slices/authSlice";
import { getMe } from "../services/auth.service";

function AuthInitializer({ children }) {
  const dispatch = useDispatch();
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      try {
        const response = await getMe();

        if (isMounted && response.success && response.data?.user) {
          const { user } = response.data;
          dispatch(
            loginSuccess({
              token: localStorage.getItem("token") || "",
              user,
            })
          );
        }
      } catch (error) {
        if (isMounted && localStorage.getItem("token")) {
          dispatch(logout());
        }
        if (error.response?.status !== 401) {
          console.error("Failed to initialize authentication:", error);
        }
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    };

    initialize();
    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  if (isInitializing) {
    return (
      <div className="flex justify-center items-center min-h-screen w-full bg-[#050505] text-zinc-100">
        <div className="h-12 w-12 border-4 border-zinc-800 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  return children;
}

export default AuthInitializer;