/**
 * Get client IP address from request
 * Handles various proxy headers and direct connections
 */
const getClientIP = (req) => {
  // Check various headers (in order of preference)
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    // X-Forwarded-For can contain multiple IPs, get the first one
    const ips = forwarded.split(',').map(ip => ip.trim());
    const ip = ips[0];
    // Normalize IPv6 localhost to IPv4 localhost
    if (ip === '::1' || ip === '::ffff:127.0.0.1') {
      return '127.0.0.1';
    }
    return ip;
  }

  const realIP = req.headers['x-real-ip'];
  if (realIP) {
    // Normalize IPv6 localhost to IPv4 localhost
    if (realIP === '::1' || realIP === '::ffff:127.0.0.1') {
      return '127.0.0.1';
    }
    return realIP;
  }

  const cfConnectingIP = req.headers['cf-connecting-ip']; // Cloudflare
  if (cfConnectingIP) {
    return cfConnectingIP;
  }

  // Fallback to connection remote address
  let ip = req.connection?.remoteAddress || 
           req.socket?.remoteAddress || 
           req.ip || 
           'unknown';
  
  // Normalize IPv6 localhost to IPv4 localhost
  if (ip === '::1' || ip === '::ffff:127.0.0.1') {
    ip = '127.0.0.1';
  }
  
  return ip;
};

module.exports = getClientIP;

