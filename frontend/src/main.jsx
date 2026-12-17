import "@/utils/pdfBrowserRuntime";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "simplebar-react/dist/simplebar.min.css";
import "flatpickr/dist/themes/light.css";
import "../src/assets/scss/app.scss";
import "./assets/scss/global.css";
import { BrowserRouter } from "react-router-dom";
import "react-toastify/dist/ReactToastify.css";
import { Provider } from "react-redux";
import store from "./store";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { installGlobalErrorHandlers } from "@/lib/errorEnvelope";
import { notifyError } from "@/lib/toast";

//import './server';

installGlobalErrorHandlers((message) => notifyError(message, { id: "global-error" }));

ReactDOM.createRoot(document.getElementById("root")).render(
  <>
    <BrowserRouter>
      <Provider store={store}>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </Provider>
    </BrowserRouter>
  </>
);
