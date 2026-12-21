const express = require("express");
const swaggerDocument = require("./openapi.json");

const router = express.Router();
const swaggerCDN = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0";

// Dokumen OpenAPI 3.0.3 dapat dibaca Swagger UI, Postman, atau client lain.
router.get("/openapi.json", (req, res) => {
  res.json(swaggerDocument);
});

// Aset Swagger UI dimuat dari CDN agar tidak bergantung pada file statis.
router.get("/api-docs", (req, res) => {
  res.type("html").send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>JejakSehat API - Swagger UI</title>
  <link rel="stylesheet" href="${swaggerCDN}/swagger-ui.css">
  <style>
    body { margin: 0; background: #f8fafc; }
    .topbar { display: none; }
    .swagger-ui .info { margin: 28px 0 16px; }
    .swagger-ui .info .title { color: #0f766e; }
    .swagger-ui .btn.authorize { border-color: #0f766e; color: #0f766e; }
    .swagger-ui .btn.authorize svg { fill: #0f766e; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="${swaggerCDN}/swagger-ui-bundle.js"></script>
  <script>
    window.onload = function () {
      SwaggerUIBundle({
        url: "/openapi.json",
        dom_id: "#swagger-ui",
        deepLinking: true,
        persistAuthorization: true,
        tryItOutEnabled: true,
        displayRequestDuration: true,
        defaultModelsExpandDepth: 1,
        validatorUrl: null
      });
    };
  </script>
</body>
</html>`);
});

module.exports = router;
