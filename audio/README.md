# Audio Folder

Place your audio files here!

## Required Files

**Success Audio**: `success.mp3` (or `success.wav`, `success.ogg`, etc.)
- This will be played when code executes successfully
- Supported formats: MP3, WAV, OGG

**Failure Audio**: `failure.mp3` (or `failure.wav`, `failure.ogg`, etc.)
- This will be played when code execution fails
- Supported formats: MP3, WAV, OGG

## How to Use

1. Copy your audio files to this `audio` folder
2. Name them:
   - `success.mp3` (for success)
   - `failure.mp3` (for failure)

3. The extension will automatically play them when code succeeds or fails!

## Alternative: Use URLs

If you prefer to use online audio files, you can set the URLs in VS Code settings:
- `codewithfun.successAudioUrl` = `https://example.com/success-sound.mp3`
- `codewithfun.failureAudioUrl` = `https://example.com/failure-sound.mp3`

## Disable Audio

If you don't want audio, you can disable it in settings:
- `codewithfun.enableAudio` = `false`
