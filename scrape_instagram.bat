@echo off
REM Instagram Scraper Batch File for Windows
REM Replace 'your_username' with your actual Instagram username

echo Starting Instagram scraper...
cd /d "%~dp0"

REM Replace 'your_username' with your actual Instagram username
python instagram_scraper.py your_username --max-posts 10 --output public/posts.json

if %errorlevel% equ 0 (
    echo Instagram scraper completed successfully!
    echo Posts saved to public/posts.json
) else (
    echo Error: Instagram scraper failed!
    pause
)

echo.
echo Press any key to exit...
pause > nul
