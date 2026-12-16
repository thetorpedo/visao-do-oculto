import fs from "fs"
import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from "vite-plugin-pwa"

const CATEGORIAS_DADOS = [
  "poderes",
  "rituais",
  "equipamentos",
  "origens",
  "trilhas",
  "regras",
  "ameacas",
] as const

function bundleStaticDataPlugin(mode: string): Plugin {
  return {
    name: "bundle-static-data",
    apply: "build",
    closeBundle() {
      if (mode === "publico") return

      const dataDir = path.resolve(__dirname, "public/data")
      const indexPath = path.join(dataDir, "index.json")
      if (!fs.existsSync(indexPath)) return

      const index = JSON.parse(fs.readFileSync(indexPath, "utf-8")) as Record<string, string[]>
      const dados: Record<string, unknown[]> = {}
      const arquivos: { nome: string; categoria: string; itens: number }[] = []

      for (const categoria of CATEGORIAS_DADOS) {
        dados[categoria] = []
        const caminhos = index[categoria] ?? []

        for (const caminho of caminhos) {
          const arquivoPath = path.join(dataDir, caminho)
          if (!fs.existsSync(arquivoPath)) continue

          const parsed = JSON.parse(fs.readFileSync(arquivoPath, "utf-8"))
          if (!Array.isArray(parsed) || parsed.length === 0) continue

          dados[categoria].push(...parsed)
          const nomeArquivo = caminho.split("/").pop() ?? caminho
          arquivos.push({ nome: nomeArquivo, categoria, itens: parsed.length })
        }
      }

      const outDir = path.resolve(__dirname, "dist/data")
      fs.mkdirSync(outDir, { recursive: true })
      fs.writeFileSync(
        path.join(outDir, "bundle.json"),
        JSON.stringify({ dados, arquivos }),
        "utf-8",
      )
    },
  }
}

export default defineConfig(({ mode }) => {
  const isPrivado = mode !== "publico"

  return {
    plugins: [
      react(),
      tailwindcss(),
      bundleStaticDataPlugin(mode),
      VitePWA({
        registerType: "autoUpdate",
        manifest: {
          name: "Visão do Oculto",
          short_name: "Visão do Oculto",
          description: "Ferramenta de consulta rápida para Ordem Paranormal RPG",
          lang: "pt-BR",
          start_url: "/",
          scope: "/",
          display: "standalone",
          theme_color: "#121514",
          background_color: "#121514",
          icons: [
            {
              src: "/pwa-192x192.png",
              sizes: "192x192",
              type: "image/png",
              purpose: "any",
            },
            {
              src: "/pwa-512x512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "any",
            },
            {
              src: "/pwa-maskable-512x512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          globPatterns: ["**/*.{js,css,html,svg,png,jpg,jpeg,webp,woff,woff2,ttf,otf}"],
          globIgnores: ["files/**", "data/**", "pdf.worker*.mjs"],
          navigateFallback: "/index.html",
          navigateFallbackDenylist: [/^\/files\//, /^\/data\//],
          runtimeCaching: [
            ...(isPrivado
              ? [
                  {
                    urlPattern: /\/data\/bundle\.json$/,
                    handler: "NetworkFirst" as const,
                    options: {
                      cacheName: "dados-privados",
                      networkTimeoutSeconds: 5,
                      cacheableResponse: {
                        statuses: [200],
                      },
                    },
                  },
                ]
              : []),
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: "StaleWhileRevalidate",
              options: {
                cacheName: "google-fonts-stylesheets",
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: "CacheFirst",
              options: {
                cacheName: "google-fonts-webfonts",
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  }
})