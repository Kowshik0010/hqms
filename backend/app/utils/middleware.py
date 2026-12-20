from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
import json


class CommonResponseMiddleware(BaseHTTPMiddleware):

    async def dispatch(self, request: Request, call_next):

        # SKIP Swagger / OpenAPI routes
        if (
            request.url.path.startswith("/docs")
            or request.url.path.startswith("/openapi.json")
            or request.url.path.startswith("/redoc")
        ):
            return await call_next(request)

        try:
            response = await call_next(request)

            if "application/json" in response.headers.get("content-type", ""):

                body = b""
                async for chunk in response.body_iterator:
                    body += chunk

                data = json.loads(body.decode()) if body else {}

                # ❌ Error case
                if response.status_code >= 400:
                    message = (
                        data.get("detail")
                        if isinstance(data, dict)
                        else "Error"
                    )

                    return JSONResponse(
                        status_code=response.status_code,
                        content={
                            "success": False,
                            "data": None,
                            "message": message or "Error",
                        },
                    )

                # ✅ SUCCESS CASE

                if isinstance(data, dict):
                    message = data.get("message", "Success")
                    actual_data = data.get("data", data)

                    if actual_data is None:
                        actual_data = data
                else:
                    actual_data = data
                    message = "Success"

                return JSONResponse(
                    status_code=response.status_code,
                    content={
                        "success": True,
                        "data": actual_data,
                        "message": message,
                    },
                )

            return response

        except Exception as e:
            # LOG TO FILE FOR DEBUGGING
            with open("error_log.txt", "a") as f:
                import traceback
                f.write(f"\n--- ERROR AT {json.dumps(str(request.url))} ---\n")
                f.write(traceback.format_exc())
            return JSONResponse(
                status_code=500,
                content={
                    "success": False,
                    "data": None,
                    "message": str(e),
                },
            )
