import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  if (env.VITE_GATEWAY === "hosted")
    return { server: { proxy: { "/api/v1": "http://127.0.0.1:5194" } } };
  if (env.VITE_GATEWAY !== "local") return {};
  const services = [
    "calculator",
    "tracker",
    "wallet",
    "auth",
    "reports",
    "certificates",
  ];
  return {
    server: {
      proxy: Object.fromEntries(
        services.map((service, i) => [
          "/api/v1/" + service,
          "http://127.0.0.1:" + (8081 + i),
        ]),
      ),
    },
  };
});
