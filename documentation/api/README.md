# API reference

The runtime OpenAPI specification is served at `/api/v1/openapi.json`; Swagger UI is at `/api/v1/docs`.

Browser login returns the user and sets HttpOnly cookies. Native clients and Swagger can send `x-client-type: mobile` to login/register/refresh to obtain access and refresh tokens. Use Swagger's **Authorize** action with the access token; never paste the refresh token into Bearer authorization.

Success responses are `{ data, meta? }`. Validation and authorization failures are `{ error: { code, message, details? } }`. Lists support bounded pagination, literal-text search, sort allowlists and active filters for branches/warehouses. Employee listing is scoped by assigned branches.

Core routes: auth register/login/refresh/logout/me; organization GET/PUT; branch GET/POST/PATCH; warehouse GET/POST/PATCH; employee GET/POST; role/permission GET; immutable audit-log GET. Refer to OpenAPI for precise request schemas.

Optional integration routes are absent until their implementation phase. A missing Paystack, Brevo, Redis or Cloudinary configuration does not create a fake successful operation.

Phase 2 endpoints and role boundaries are described in [Stock operations](../workflows/STOCK.md) and Swagger.
