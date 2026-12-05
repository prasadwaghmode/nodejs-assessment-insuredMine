module.exports = {
  apps: [
    {
      name: "nodejs-assessment",
      script: "./server.js",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      restart_delay: 3000,
      max_restarts: 20,
      time: true,
      env: {
        NODE_ENV: "production"
      }
    }
  ]
};
