import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite' //added


// https://vite.dev/config/
export default defineConfig({
  	plugins: [
		tailwindcss(), //added
		react()
	],

	test: {
		globals: true,              
		environment: 'jsdom',      
		setupFiles: './src/setupTests.js',
		include: ['src/**/*.{test,spec}.{js,ts,jsx,tsx}'], // test file patterns
	},
})
