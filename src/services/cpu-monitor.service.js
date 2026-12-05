let monitorStarted = false;

function startCpuMonitor() {
  if (monitorStarted || process.env.CPU_MONITOR_ENABLED === "false") return;
  monitorStarted = true;

  const threshold = Number(process.env.CPU_THRESHOLD || 70);
  const intervalMs = Number(process.env.CPU_SAMPLE_INTERVAL_MS || 5000);
  const requiredSamples = Number(process.env.CPU_THRESHOLD_CONSECUTIVE_SAMPLES || 3);

  let previousCpu = process.cpuUsage();
  let previousTime = process.hrtime.bigint();
  let consecutiveHighSamples = 0;

  console.log(
    `CPU monitor enabled: process CPU threshold ${threshold}% for ${requiredSamples} consecutive samples.`
  );

  const timer = setInterval(() => {
    const currentCpu = process.cpuUsage();
    const currentTime = process.hrtime.bigint();

    const elapsedMicros = Number(currentTime - previousTime) / 1000;
    const usedMicros =
      (currentCpu.user - previousCpu.user) +
      (currentCpu.system - previousCpu.system);

    const cpuPercent = elapsedMicros > 0
      ? (usedMicros / elapsedMicros) * 100
      : 0;

    previousCpu = currentCpu;
    previousTime = currentTime;

    console.log(`[CPU Monitor] Node.js process CPU: ${cpuPercent.toFixed(2)}%`);

    if (cpuPercent >= threshold) consecutiveHighSamples += 1;
    else consecutiveHighSamples = 0;

    if (consecutiveHighSamples >= requiredSamples) {
      clearInterval(timer);
      console.error(
        `[CPU Monitor] CPU stayed above ${threshold}% for ${requiredSamples} samples. Exiting so PM2/Nodemon can restart the server.`
      );
      // In production run with PM2 (autorestart enabled in ecosystem.config.js).
      // During development nodemon will restart the process.
      process.exit(1);
    }
  }, intervalMs);

  timer.unref();
}

module.exports = { startCpuMonitor };
