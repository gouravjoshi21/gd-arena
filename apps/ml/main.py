import sys
# Guard against Windows torchcodec native loading issue
if "torchcodec" not in sys.modules:
    sys.modules["torchcodec"] = None

from app.core.cuda_utils import preload_cudnn
preload_cudnn()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import router

app = FastAPI(title="GD Arena API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
