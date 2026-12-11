/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    output: "export",
    allowedDevOrigins: ["192.168.1.*"],
    agentRules: false,
    experimental: { agentUpgrade: false }
};

module.exports = nextConfig;
