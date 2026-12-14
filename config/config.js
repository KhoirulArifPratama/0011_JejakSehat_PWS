require("dotenv").config();

const development = {
  username: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD ?? process.env.DB_PASS ?? "",
  database: process.env.DB_NAME || process.env.DB_DATABASE || "jejaksehat",
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 5432),
  dialect: "postgres",
  logging: false
};

// Production membaca POSTGRES_URL (Supabase / Vercel Postgres).
const production = {
  use_env_variable: "POSTGRES_URL",
  dialect: "postgres",
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false
    }
  },
  logging: false,
  pool: {
    max: 3,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
};

module.exports = {
  development,
  production
};
