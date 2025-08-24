// import { defineConfig } from 'vite'
// import react from '@vitejs/plugin-react'

// // https://vite.dev/config/
// export default defineConfig({
//   plugins: [react()],
// })

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // This will proxy any request starting with /api or /proxy
      // to your backend server running on port 5001.
      "/api": {
        target: "http://localhost:5001",
        changeOrigin: true,
      },
      "/proxy": {
        target: "http://localhost:5001",
        changeOrigin: true,
      },
    },
  },
});
