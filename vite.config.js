import {fileURLToPath} from 'node:url';
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {rolldownOptions: {output:{codeSplitting:{groups:[{name:'vendor',test:/node_modules/}]}},input: {main:fileURLToPath(new URL('./index.html',import.meta.url)),audioLab:fileURLToPath(new URL('./audio-lab/index.html',import.meta.url))}}}
});
