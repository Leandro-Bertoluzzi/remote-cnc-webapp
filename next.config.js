/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    output: "export",
    allowedDevOrigins: ["192.168.1.*"],
};

module.exports = nextConfig;
