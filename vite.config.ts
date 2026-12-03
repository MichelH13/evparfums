import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({plugins:[react(),VitePWA({registerType:'autoUpdate',
 includeAssets:['icons/*.png'],
 manifest:{name:'EV PARFUMS BUSINESS',short_name:'EV Business',description:'Gestão de perfumaria',
  start_url:'/',display:'standalone',orientation:'portrait',background_color:'#0a0a0a',theme_color:'#0a0a0a',
  icons:[{src:'/icons/icon-192.png',sizes:'192x192',type:'image/png'},{src:'/icons/icon-512.png',sizes:'512x512',type:'image/png'},
         {src:'/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},
 // Cache só de arquivos estáticos. Chamadas ao Supabase NUNCA são cacheadas nem enfileiradas offline.
 workbox:{globPatterns:['**/*.{js,css,html,png,svg,woff2}'],navigateFallback:'/index.html',runtimeCaching:[]}})]})
