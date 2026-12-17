import React, { useState } from "react";
import Textinput from "@/components/ui/Textinput";
import Checkbox from "@/components/ui/Checkbox";
import { useNavigate } from "react-router-dom";
import Button from "@/components/ui/Button";
import { useDispatch } from "react-redux";
import { setUser } from "@/store/api/auth/authSlice";
import { toast } from "react-toastify";
import AuthService from "@/services/AuthService";
import Icon from "@/components/ui/Icon";

const LoginForm = () => {
  // const [login, { isLoading, isError, error, isSuccess }] = useLoginMutation();
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const dispatch = useDispatch();

  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    if (isLoading) return;
    setLoginError("");
    setIsLoading(true);
    try {
      const data = {
        email,
        password,
      };

      const svc = new AuthService();

      // Log in and get the token
      const { token } = await svc.login(data);

      if (!token) {
        throw new Error("No token received!");
      }

      svc.persistSession(token);

      // Now get the current user info with the token set
      const loggedInUserInfo = await svc.getCurrentUser();
      localStorage.setItem("user", JSON.stringify(loggedInUserInfo));

      toast.success("Login Successful");

      // Update Redux state
      dispatch(setUser(loggedInUserInfo));

      // Navigate to dashboard
      navigate("/dashboard");
    } catch (error) {
      setLoginError(
        error.loginErrorMessage ||
          "We could not complete your sign-in. Please try again shortly."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="login-form space-y-4"
      autoComplete="on"
    >
      <Textinput
        label="email or username"
        id="login-email"
        placeholder="Enter your email or username"
        required
        type="text"
        classLabel="login-field-label"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setLoginError("");
        }}
        className="h-[48px] font-bold"
      />
      <Textinput
        label="password"
        type={showPassword ? "text" : "password"}
        id="login-password"
        placeholder="Enter your password"
        required
        classLabel="login-field-label"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          setLoginError("");
        }}
        className="h-[48px]"
      />

      {loginError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800 dark:border-rose-400/25 dark:bg-rose-500/10 dark:text-rose-200"
        >
          <span className="mt-0.5 shrink-0 text-xl" aria-hidden="true">
            <Icon icon="heroicons:exclamation-circle" />
          </span>
          <div>
            <p className="text-sm font-semibold">Unable to sign in</p>
            <p className="mt-1 text-sm leading-5">{loginError}</p>
          </div>
        </div>
      )}

      <div className="login-show-password">
        <Checkbox
          value={showPassword}
          label="Show password"
          onChange={() => setShowPassword(!showPassword)}
        />
      </div>
      <div className="flex justify-end">
        {/* <Link
          to='/forgot-password'
          className='text-sm text-slate-800 dark:text-slate-400 leading-6 font-medium'
        >
          Forgot Password?
        </Link> */}
      </div>

      <Button
        type="submit"
        text="Sign in"
        className="login-submit-button w-full h-[52px] rounded-xl font-semibold text-base transition-all duration-300"
        isLoading={isLoading}
      />
    </form>
  );
};

export default LoginForm;
