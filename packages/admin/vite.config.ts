import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The admin app is a separate deployment; it runs on its own port so it can be
// served independently from the public web app (see ADMIN_URL on the backend).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
  },
  preview: {
    port: 5174,
  },
});
