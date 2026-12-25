import type {NextConfig} from 'next';
const nextConfig:NextConfig={
 distDir: process.env.BEVFLOW_E2E === '1' ? '.next/e2e' : '.next',
 transpilePackages:['@bevflow/api-client','@bevflow/shared-types','@bevflow/validation','@bevflow/constants'],
 turbopack:{rules:{'*.css':{loaders:['@tailwindcss/turbopack'],as:'*.css'}}},
 async rewrites(){return [{source:'/api/v1/:path*',destination:(process.env.API_PROXY_TARGET??'http://localhost:4000')+'/api/v1/:path*'}];}
};
export default nextConfig;
