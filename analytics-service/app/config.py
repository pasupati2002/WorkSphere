import os


class Settings:
    service_api_key: str = os.getenv("ANALYTICS_SERVICE_API_KEY", "")
    app_name: str = "WorkSphere Analytics Service"


settings = Settings()
