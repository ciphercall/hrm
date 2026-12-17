import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import rollupReplace from "@rollup/plugin-replace";
// https://vitejs.dev/config/
export default defineConfig(({ command }) => {
  const appBuildId = Date.now().toString(36);
  const appVersionPlugin = {
    name: "app-version-endpoint",
    configureServer(server) {
      server.middlewares.use("/app-version.json", (_request, response) => {
        response.setHeader(
          "Cache-Control",
          "no-store, no-cache, must-revalidate"
        );
        response.setHeader("Content-Type", "application/json");
        response.end(JSON.stringify({ buildId: appBuildId }));
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "app-version.json",
        source: JSON.stringify({ buildId: appBuildId }),
      });
    },
  };

  return {
    resolve: {
      alias: [
        {
          // "@": path.resolve(__dirname, "./src"),
          find: "@",
          replacement: path.resolve(__dirname, "./src"),
        },
      ],
    },

    plugins: [
      appVersionPlugin,
      rollupReplace({
        preventAssignment: true,
        values: {
          __DEV__: JSON.stringify(command === "serve"),
          __APP_BUILD_ID__: JSON.stringify(appBuildId),
        },
      }),
      react(),
    ],
    server: {
      proxy: {
        "/api": "http://localhost:5000/", // the address that u serve in the backend
      },
    },
  };
});
