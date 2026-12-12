import { Service } from '../models/Service.js';
import { logEvent } from '../utils/logger.js';

const DEFAULT_INTERVAL_MS = 60_000;
const DEFAULT_TIMEOUT_MS = 5_000;

function parseAllowedHosts(value) {
  return new Set(
    (value || '')
      .split(',')
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function probeEndpoint(endpointUrl, { allowedHosts, fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  let url;
  try {
    url = new URL(endpointUrl);
  } catch {
    return { endpointHealth: 'blocked', endpointLastStatusCode: null, endpointLastError: 'invalid_url' };
  }

  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    !allowedHosts.has(url.host.toLowerCase())
  ) {
    return { endpointHealth: 'blocked', endpointLastStatusCode: null, endpointLastError: 'host_not_allowlisted' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal
    });
    const endpointHealth = response.status >= 200 && response.status < 300 ? 'healthy' : 'unhealthy';
    return {
      endpointHealth,
      endpointLastStatusCode: response.status,
      endpointLastError: endpointHealth === 'healthy' ? '' : 'non_success_status'
    };
  } catch (error) {
    return {
      endpointHealth: 'unhealthy',
      endpointLastStatusCode: null,
      endpointLastError: error.name === 'AbortError' ? 'timeout' : 'request_failed'
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function runHealthChecks({ allowedHosts, fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const hosts = allowedHosts || new Set();
  const services = await Service.find({ endpointUrl: { $nin: ['', null] } }).select('_id endpointUrl').lean();
  const checkedAt = new Date();

  for (const service of services) {
    const result = await probeEndpoint(service.endpointUrl, { allowedHosts: hosts, fetchImpl, timeoutMs });
    await Service.updateOne(
      { _id: service._id },
      {
        $set: {
          ...result,
          endpointLastCheckedAt: checkedAt
        }
      }
    );
  }
  return services.length;
}

export function startHealthMonitor({
  allowedHosts = parseAllowedHosts(process.env.HEALTH_CHECK_ALLOWED_HOSTS),
  intervalMs = Number(process.env.HEALTH_CHECK_INTERVAL_MS) || DEFAULT_INTERVAL_MS,
  timeoutMs = Number(process.env.HEALTH_CHECK_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS,
  logger = logEvent
} = {}) {
  if (allowedHosts.size === 0) {
    logger({ event: 'health_monitor_disabled', reason: 'no_allowed_hosts_configured' });
    return () => {};
  }

  let activeRun = null;
  const run = async () => {
    if (activeRun) return activeRun;
    activeRun = (async () => {
      try {
        const checked = await runHealthChecks({ allowedHosts, timeoutMs });
        logger({ event: 'health_checks_completed', checked });
      } catch (error) {
        logger({ event: 'health_checks_failed', error: error.name || 'Error' });
      } finally {
        activeRun = null;
      }
    })();
    return activeRun;
  };

  void run();
  const timer = setInterval(run, intervalMs);
  timer.unref();
  logger({ event: 'health_monitor_started', intervalMs, allowedHostCount: allowedHosts.size });
  return async () => {
    clearInterval(timer);
    await activeRun;
  };
}
