@'
from app.main import app

print("\nIMAGE ROUTER REGISTRATION:")

for route in app.routes:
    print(
        "Type:", type(route).__name__,
        "| Path:", getattr(route, "path", "Not directly available"),
        "| Name:", getattr(route, "name", "")
    )

print("\nOPENAPI IMAGE ENDPOINTS:")

schema = app.openapi()

for path, methods in schema["paths"].items():
    if "images" in path.lower():
        print(path, list(methods.keys()))
'@ | Set-Content check_routes.py