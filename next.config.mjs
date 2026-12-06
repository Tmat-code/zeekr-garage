/** @type {import('next').NextConfig} */
const nextConfig = {
  // Standalone output giver et lille Docker-image (kun det noedvendige + server.js).
  output: 'standalone',
  experimental: {
    // P93c: instrumentation.ts starter push-afsenderen, når serveren starter.
    instrumentationHook: true,
    // pdfkit er et server-only modul der ikke maa bundles af webpack.
    serverComponentsExternalPackages: ['pdfkit', 'fontkit', 'web-push'],
    // pdfkit har AFM-font-filer der skal med i standalone-outputtet, ellers
    // fejler PDF-genereringen i Docker. P40: det samme for den indlejrede
    // Unicode-font (Liberation Sans) i assets/fonts.
    outputFileTracingIncludes: {
      '/api/admin/rapport/pdf': ['./node_modules/pdfkit/js/data/**/*', './assets/fonts/**/*'],
    },
  },
  // P93b: service workeren skal altid hentes frisk (også gennem Cloudflare),
  // så en rettelse slår igennem med det samme.
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        ],
      },
    ];
  },
};

export default nextConfig;
