import os
from moviepy.editor import (
    VideoFileClip,
    AudioFileClip,
    TextClip,
    CompositeVideoClip,
    concatenate_videoclips,
    ColorClip
)
from moviepy.video.fx.all import resize, fadein, fadeout
import numpy as np
from typing import Optional
import tempfile
import requests

class VideoRenderer:
    def __init__(self):
        self.temp_dir = tempfile.gettempdir()
        
    def render(
        self,
        script: str,
        duration: int,
        style: str,
        background_music: Optional[str] = None
    ) -> bytes:
        clips = []
        
        background = ColorClip(
            size=(1080, 1920),
            color=(0, 0, 0),
            duration=duration
        )
        
        text_clip = TextClip(
            script,
            fontsize=70,
            color='white',
            size=(980, None),
            method='caption',
            align='center',
            font='Arial-Bold'
        )
        text_clip = text_clip.set_position('center').set_duration(duration)
        text_clip = fadein(text_clip, 0.5)
        text_clip = fadeout(text_clip, 0.5)
        
        video = CompositeVideoClip([background, text_clip])
        
        if background_music:
            try:
                audio = AudioFileClip(background_music)
                audio = audio.subclip(0, min(duration, audio.duration))
                audio = audio.volumex(0.3)
                video = video.set_audio(audio)
            except Exception as e:
                print(f"Erro ao adicionar áudio: {e}")
        
        output_path = os.path.join(self.temp_dir, f"video_{os.urandom(8).hex()}.mp4")
        
        video.write_videofile(
            output_path,
            fps=30,
            codec='libx264',
            audio_codec='aac',
            preset='medium',
            threads=4,
            logger=None
        )
        
        with open(output_path, 'rb') as f:
            video_bytes = f.read()
        
        os.remove(output_path)
        
        video.close()
        if background_music:
            audio.close()
        
        return video_bytes
    
    def download_asset(self, url: str) -> str:
        response = requests.get(url, stream=True)
        response.raise_for_status()
        
        file_path = os.path.join(self.temp_dir, f"asset_{os.urandom(8).hex()}")
        
        with open(file_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        
        return file_path
