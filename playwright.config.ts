import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./tests/e2e',fullyParallel:false,workers:1,timeout:120000,expect:{timeout:30000},
 use:{baseURL:'http://localhost:3100',channel:'msedge',trace:'retain-on-failure',screenshot:'only-on-failure'},
 reporter:[['list'],['html',{open:'never'}]],
 webServer:[
  {command:'npm run test:serve -w @bevflow/backend',url:'http://127.0.0.1:4010/api/v1/ready',timeout:300000,reuseExistingServer:false},
  {command:'npm run dev -w management-web -- --port 3100',url:'http://localhost:3100',env:{BEVFLOW_E2E:'1',API_PROXY_TARGET:'http://127.0.0.1:4010'},timeout:300000,reuseExistingServer:false},
  {command:'npm run dev -w customer-web -- --port 3101',url:'http://localhost:3101',env:{BEVFLOW_E2E:'1',API_PROXY_TARGET:'http://127.0.0.1:4010'},timeout:300000,reuseExistingServer:false},
 ],
});
