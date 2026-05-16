// vite.config.ts
import { defineConfig } from "file:///home/runner/workspace/artifacts/prompt-or-die/node_modules/.pnpm/vite@5.4.21_@types+node@22.19.19/node_modules/vite/dist/node/index.js";
import path from "path";
var __vite_injected_original_dirname = "/home/runner/workspace/artifacts/prompt-or-die";
var rawPort = process.env.PORT;
if (!rawPort) throw new Error("PORT environment variable is required but was not provided.");
var port = Number(rawPort);
if (Number.isNaN(port) || port <= 0) throw new Error(`Invalid PORT value: "${rawPort}"`);
var basePath = process.env.BASE_PATH;
if (!basePath) throw new Error("BASE_PATH environment variable is required but was not provided.");
var vite_config_default = defineConfig({
  base: basePath,
  plugins: [
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("file:///home/runner/workspace/artifacts/prompt-or-die/node_modules/.pnpm/@replit+vite-plugin-runtime-error-modal@0.0.3/node_modules/@replit/vite-plugin-runtime-error-modal/dist/index.mjs").then((m) => m.default()),
      await import("file:///home/runner/workspace/artifacts/prompt-or-die/node_modules/.pnpm/@replit+vite-plugin-cartographer@0.2.8/node_modules/@replit/vite-plugin-cartographer/dist/index.mjs").then(
        (m) => m.cartographer({ root: path.resolve(__vite_injected_original_dirname) })
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@assets": path.resolve(__vite_injected_original_dirname, "..", "..", "attached_assets")
    }
  },
  root: path.resolve(__vite_injected_original_dirname),
  build: {
    outDir: path.resolve(__vite_injected_original_dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    port,
    strictPort: true,
    host: "0.0.0.0",
    allowedHosts: true,
    fs: { strict: true },
    proxy: {
      "/api": { target: "http://localhost:3001", changeOrigin: false }
    }
  },
  preview: { port, host: "0.0.0.0", allowedHosts: true }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvaG9tZS9ydW5uZXIvd29ya3NwYWNlL2FydGlmYWN0cy9wcm9tcHQtb3ItZGllXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvaG9tZS9ydW5uZXIvd29ya3NwYWNlL2FydGlmYWN0cy9wcm9tcHQtb3ItZGllL3ZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9ob21lL3J1bm5lci93b3Jrc3BhY2UvYXJ0aWZhY3RzL3Byb21wdC1vci1kaWUvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tIFwidml0ZVwiO1xuaW1wb3J0IHBhdGggZnJvbSBcInBhdGhcIjtcblxuY29uc3QgcmF3UG9ydCA9IHByb2Nlc3MuZW52LlBPUlQ7XG5pZiAoIXJhd1BvcnQpIHRocm93IG5ldyBFcnJvcihcIlBPUlQgZW52aXJvbm1lbnQgdmFyaWFibGUgaXMgcmVxdWlyZWQgYnV0IHdhcyBub3QgcHJvdmlkZWQuXCIpO1xuY29uc3QgcG9ydCA9IE51bWJlcihyYXdQb3J0KTtcbmlmIChOdW1iZXIuaXNOYU4ocG9ydCkgfHwgcG9ydCA8PSAwKSB0aHJvdyBuZXcgRXJyb3IoYEludmFsaWQgUE9SVCB2YWx1ZTogXCIke3Jhd1BvcnR9XCJgKTtcblxuY29uc3QgYmFzZVBhdGggPSBwcm9jZXNzLmVudi5CQVNFX1BBVEg7XG5pZiAoIWJhc2VQYXRoKSB0aHJvdyBuZXcgRXJyb3IoXCJCQVNFX1BBVEggZW52aXJvbm1lbnQgdmFyaWFibGUgaXMgcmVxdWlyZWQgYnV0IHdhcyBub3QgcHJvdmlkZWQuXCIpO1xuXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVDb25maWcoe1xuICBiYXNlOiBiYXNlUGF0aCxcbiAgcGx1Z2luczogW1xuICAgIC4uLihwcm9jZXNzLmVudi5OT0RFX0VOViAhPT0gXCJwcm9kdWN0aW9uXCIgJiYgcHJvY2Vzcy5lbnYuUkVQTF9JRCAhPT0gdW5kZWZpbmVkXG4gICAgICA/IFtcbiAgICAgICAgICBhd2FpdCBpbXBvcnQoXCJAcmVwbGl0L3ZpdGUtcGx1Z2luLXJ1bnRpbWUtZXJyb3ItbW9kYWxcIikudGhlbigobSkgPT4gbS5kZWZhdWx0KCkpLFxuICAgICAgICAgIGF3YWl0IGltcG9ydChcIkByZXBsaXQvdml0ZS1wbHVnaW4tY2FydG9ncmFwaGVyXCIpLnRoZW4oKG0pID0+XG4gICAgICAgICAgICBtLmNhcnRvZ3JhcGhlcih7IHJvb3Q6IHBhdGgucmVzb2x2ZShpbXBvcnQubWV0YS5kaXJuYW1lKSB9KVxuICAgICAgICAgICksXG4gICAgICAgIF1cbiAgICAgIDogW10pLFxuICBdLFxuICByZXNvbHZlOiB7XG4gICAgYWxpYXM6IHtcbiAgICAgIFwiQGFzc2V0c1wiOiBwYXRoLnJlc29sdmUoaW1wb3J0Lm1ldGEuZGlybmFtZSwgXCIuLlwiLCBcIi4uXCIsIFwiYXR0YWNoZWRfYXNzZXRzXCIpLFxuICAgIH0sXG4gIH0sXG4gIHJvb3Q6IHBhdGgucmVzb2x2ZShpbXBvcnQubWV0YS5kaXJuYW1lKSxcbiAgYnVpbGQ6IHtcbiAgICBvdXREaXI6IHBhdGgucmVzb2x2ZShpbXBvcnQubWV0YS5kaXJuYW1lLCBcImRpc3QvcHVibGljXCIpLFxuICAgIGVtcHR5T3V0RGlyOiB0cnVlLFxuICB9LFxuICBzZXJ2ZXI6IHtcbiAgICBwb3J0LCBzdHJpY3RQb3J0OiB0cnVlLCBob3N0OiBcIjAuMC4wLjBcIiwgYWxsb3dlZEhvc3RzOiB0cnVlLFxuICAgIGZzOiB7IHN0cmljdDogdHJ1ZSB9LFxuICAgIHByb3h5OiB7XG4gICAgICAnL2FwaSc6IHsgdGFyZ2V0OiAnaHR0cDovL2xvY2FsaG9zdDozMDAxJywgY2hhbmdlT3JpZ2luOiBmYWxzZSB9LFxuICAgIH0sXG4gIH0sXG4gIHByZXZpZXc6IHsgcG9ydCwgaG9zdDogXCIwLjAuMC4wXCIsIGFsbG93ZWRIb3N0czogdHJ1ZSB9LFxufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQTRULFNBQVMsb0JBQW9CO0FBQ3pWLE9BQU8sVUFBVTtBQURqQixJQUFNLG1DQUFtQztBQUd6QyxJQUFNLFVBQVUsUUFBUSxJQUFJO0FBQzVCLElBQUksQ0FBQyxRQUFTLE9BQU0sSUFBSSxNQUFNLDZEQUE2RDtBQUMzRixJQUFNLE9BQU8sT0FBTyxPQUFPO0FBQzNCLElBQUksT0FBTyxNQUFNLElBQUksS0FBSyxRQUFRLEVBQUcsT0FBTSxJQUFJLE1BQU0sd0JBQXdCLE9BQU8sR0FBRztBQUV2RixJQUFNLFdBQVcsUUFBUSxJQUFJO0FBQzdCLElBQUksQ0FBQyxTQUFVLE9BQU0sSUFBSSxNQUFNLGtFQUFrRTtBQUVqRyxJQUFPLHNCQUFRLGFBQWE7QUFBQSxFQUMxQixNQUFNO0FBQUEsRUFDTixTQUFTO0FBQUEsSUFDUCxHQUFJLFFBQVEsSUFBSSxhQUFhLGdCQUFnQixRQUFRLElBQUksWUFBWSxTQUNqRTtBQUFBLE1BQ0UsTUFBTSxPQUFPLDRMQUF5QyxFQUFFLEtBQUssQ0FBQyxNQUFNLEVBQUUsUUFBUSxDQUFDO0FBQUEsTUFDL0UsTUFBTSxPQUFPLDhLQUFrQyxFQUFFO0FBQUEsUUFBSyxDQUFDLE1BQ3JELEVBQUUsYUFBYSxFQUFFLE1BQU0sS0FBSyxRQUFRLGdDQUFtQixFQUFFLENBQUM7QUFBQSxNQUM1RDtBQUFBLElBQ0YsSUFDQSxDQUFDO0FBQUEsRUFDUDtBQUFBLEVBQ0EsU0FBUztBQUFBLElBQ1AsT0FBTztBQUFBLE1BQ0wsV0FBVyxLQUFLLFFBQVEsa0NBQXFCLE1BQU0sTUFBTSxpQkFBaUI7QUFBQSxJQUM1RTtBQUFBLEVBQ0Y7QUFBQSxFQUNBLE1BQU0sS0FBSyxRQUFRLGdDQUFtQjtBQUFBLEVBQ3RDLE9BQU87QUFBQSxJQUNMLFFBQVEsS0FBSyxRQUFRLGtDQUFxQixhQUFhO0FBQUEsSUFDdkQsYUFBYTtBQUFBLEVBQ2Y7QUFBQSxFQUNBLFFBQVE7QUFBQSxJQUNOO0FBQUEsSUFBTSxZQUFZO0FBQUEsSUFBTSxNQUFNO0FBQUEsSUFBVyxjQUFjO0FBQUEsSUFDdkQsSUFBSSxFQUFFLFFBQVEsS0FBSztBQUFBLElBQ25CLE9BQU87QUFBQSxNQUNMLFFBQVEsRUFBRSxRQUFRLHlCQUF5QixjQUFjLE1BQU07QUFBQSxJQUNqRTtBQUFBLEVBQ0Y7QUFBQSxFQUNBLFNBQVMsRUFBRSxNQUFNLE1BQU0sV0FBVyxjQUFjLEtBQUs7QUFDdkQsQ0FBQzsiLAogICJuYW1lcyI6IFtdCn0K
