from fastapi import FastAPI, HTTPException, Header, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
import uvicorn
import os
import io
from src.services.video_renderer import VideoRenderer
from src.utils.auth import verify_api_key

app = FastAPI(title="Video Renderer Service")

renderer = VideoRenderer()

class RenderRequest(BaseModel):
    script: str
    duration: int
    style: str
    backgroundMusic: Optional[str] = None
    title: Optional[str] = None

@app.post("/render")
async def render_video(
    request: RenderRequest,
    api_key: str = Depends(verify_api_key)
):
    try:
        video_buffer = renderer.render(
            script=request.script,
            duration=request.duration,
            style=request.style,
            background_music=request.backgroundMusic
        )
        
        return StreamingResponse(
            io.BytesIO(video_buffer),
            media_type="video/mp4",
            headers={
                "Content-Disposition": "attachment; filename=video.mp4"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "video-renderer"}

if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=int(os.getenv("PORT", 8000)),
        workers=2
    )
