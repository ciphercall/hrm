import React from "react";
import LoginForm from "./common/login-form";
import { Icon } from "@iconify/react";
import LogoWhite from "@/assets/images/logo/logo-white.svg";
import Logo from "@/assets/images/logo/logo.svg";
import "./Login.css";

const Login = () => (
  <main className="login-page">
    <section className="login-brand-panel" aria-label="HRM ERP">
      <div className="login-brand-content">
        <div className="login-brand-lockup">
          <img src={LogoWhite} alt="HRM ERP logo" />
          <span>
            HRM <b>ERP</b>
          </span>
        </div>

        <div className="login-brand-message">
          <span className="login-eyebrow">PEOPLE OPERATIONS, CONNECTED</span>
          <h1>Everything your people need, in one place.</h1>
          <p>
            Bring teams, attendance, payroll and day-to-day operations together
            with HRM ERP.
          </p>
        </div>

        <div className="login-feature-list">
          <div>
            <span>
              <Icon icon="heroicons:users" />
            </span>
            <p>
              <b>People, made simple</b>
              <small>Employee records and HR workflows</small>
            </p>
          </div>
          <div>
            <span>
              <Icon icon="heroicons:chart-bar-square" />
            </span>
            <p>
              <b>Work, in sync</b>
              <small>Operations and insights in one workspace</small>
            </p>
          </div>
        </div>
      </div>
      <div className="login-brand-orbit login-brand-orbit-one" />
      <div className="login-brand-orbit login-brand-orbit-two" />
      <div className="login-brand-grid" />
      <div className="login-brand-copyright">HRM ERP</div>
    </section>

    <section
      className="login-form-panel"
      onMouseMove={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty(
          "--login-pointer-x",
          `${event.clientX - bounds.left}px`
        );
        event.currentTarget.style.setProperty(
          "--login-pointer-y",
          `${event.clientY - bounds.top}px`
        );
      }}
    >
      <div className="login-mobile-brand">
        <img src={Logo} alt="HRM ERP logo" />
        <span>
          HRM <b>ERP</b>
        </span>
      </div>
      <div className="login-card">
        <div className="login-card-icon">
          <Icon icon="heroicons:lock-closed" />
        </div>
        <span className="login-eyebrow login-card-eyebrow">
          SECURE WORKSPACE
        </span>
        <h2>Welcome back</h2>
        <p className="login-card-description">
          Sign in with your account to continue to HRM ERP.
        </p>
        <LoginForm />
        <div className="login-security-note">
          <Icon icon="heroicons:shield-check" />
          <span>Your account is protected with secure sign-in.</span>
        </div>
      </div>
      <footer className="login-footer">
        Copyright © 2026 HRM ERP. All rights reserved.
      </footer>
    </section>
  </main>
);

export default Login;
