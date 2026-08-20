import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({plugins:[react()],server:{port:5173,host:true,proxy:{'/incois':{target:'https://iioe-2.incois.gov.in',changeOrigin:true,secure:true,rewrite:path=>path.replace(/^\/incois/,'')}}}})
