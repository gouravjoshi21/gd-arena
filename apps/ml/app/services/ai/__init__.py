from app.config.settings import settings
from app.services.ai.base import BaseAIService

_ai_service_instance = None

def get_ai_service() -> BaseAIService:
    """
    Factory function to get the appropriate AI service based on the environment.
    Uses a singleton instance so models are only loaded once.
    """
    global _ai_service_instance
    if _ai_service_instance is None:
        if settings.APP_ENV == "production":
            from app.services.ai.production import ProductionAIService
            _ai_service_instance = ProductionAIService()
        else:
            from app.services.ai.development import DevelopmentAIService
            _ai_service_instance = DevelopmentAIService()
    return _ai_service_instance
