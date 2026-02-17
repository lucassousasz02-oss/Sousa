from fastapi import HTTPException, Header
import os

async def verify_api_key(x_api_key: str = Header(...)):
    expected_key = os.getenv("RENDERER_API_KEY")
    
    if not expected_key:
        raise HTTPException(
            status_code=500,
            detail="API key não configurada no servidor"
        )
    
    if x_api_key != expected_key:
        raise HTTPException(
            status_code=401,
            detail="API key inválida"
        )
    
    return x_api_key
