// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
const vscode = require('vscode');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const os = require('os');

let stickerPanel = undefined;
let outputChannel = undefined;

/**
 * Converts a local file path or URL to a webview-compatible URI
 * @param {vscode.ExtensionContext} context
 * @param {vscode.Webview} webview - The webview instance
 * @param {string} filePath - Local file path or URL
 * @param {string} folder - Folder to search in ('stickers' or 'audio')
 * @returns {string} Webview-compatible URI
 */
function getFileUri(context, webview, filePath, folder = 'stickers') {
	// If it's already a URL (http/https), return as is
	if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
		return filePath;
	}

	// If it's a relative path, resolve it relative to extension root
	const extensionPath = context.extensionPath;
	let fullPath;
	
	if (path.isAbsolute(filePath)) {
		fullPath = filePath;
	} else {
		// Try specified folder first, then root
		const folderPath = path.join(extensionPath, folder, filePath);
		if (fs.existsSync(folderPath)) {
			fullPath = folderPath;
		} else {
			fullPath = path.join(extensionPath, filePath);
		}
	}

	// Convert to webview URI
	const uri = vscode.Uri.file(fullPath);
	return webview.asWebviewUri(uri).toString();
}

/**
 * Legacy function for GIFs (for backward compatibility)
 */
function getGifUri(context, webview, gifPath) {
	return getFileUri(context, webview, gifPath, 'stickers');
}

/**
 * Plays an audio file using the system's default audio player
 * @param {string} audioFilePath - Full path to the audio file
 * @param {vscode.OutputChannel} outputChannel - Output channel for logging
 */
function playAudioFile(audioFilePath, outputChannel) {
	const platform = process.platform;
	
	try {
		if (outputChannel) {
			outputChannel.appendLine(`Attempting to play audio: ${audioFilePath}`);
		}
		
		if (platform === 'win32') {
			// Windows: Use .NET MediaPlayer (simpler, more reliable, completely hidden)
			const normalizedPath = audioFilePath.replace(/\\/g, '/');
			const command = `powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -Command "Add-Type -AssemblyName presentationCore; $player = New-Object System.Windows.Media.MediaPlayer; $player.Volume = 0.7; $uri = [System.Uri]::new('file:///${normalizedPath}'); $player.Open($uri); $player.Play(); Start-Sleep -Seconds 1; while ($player.NaturalDuration.HasTimeSpan -and $player.Position -lt $player.NaturalDuration.TimeSpan) { Start-Sleep -Milliseconds 100 }"`;
			
			exec(command, { windowsHide: true }, (error, stdout, stderr) => {
				if (error) {
					if (outputChannel) {
						outputChannel.appendLine(`Audio playback error: ${error.message}`);
						if (stderr) outputChannel.appendLine(`Stderr: ${stderr}`);
					}
					console.error('Audio playback failed:', error);
					
					// Fallback: Try Windows Media Player COM object
					const fallbackCmd = `powershell -WindowStyle Hidden -NoProfile -ExecutionPolicy Bypass -Command "$wmp = New-Object -ComObject WMPlayer.OCX; $wmp.settings.volume = 70; $wmp.URL = '${normalizedPath}'; $wmp.controls.play(); Start-Sleep -Seconds 1; while ($wmp.playState -eq 3) { Start-Sleep -Milliseconds 100 }"`;
					exec(fallbackCmd, { windowsHide: true }, (err) => {
						if (err && outputChannel) {
							outputChannel.appendLine(`Fallback also failed: ${err.message}`);
						} else if (outputChannel) {
							outputChannel.appendLine('✅ Audio played with fallback method!');
						}
					});
					return;
				}
				if (outputChannel) {
					outputChannel.appendLine('✅ Audio played successfully!');
				}
			});
		} else if (platform === 'darwin') {
			// macOS: use afplay (plays in background by default)
			exec(`afplay "${audioFilePath}"`, (error) => {
				if (error && outputChannel) {
					outputChannel.appendLine(`Audio playback error: ${error.message}`);
				}
			});
		} else {
			// Linux: use paplay or aplay (plays in background)
			exec(`paplay "${audioFilePath}" 2>/dev/null || aplay "${audioFilePath}" 2>/dev/null`, (error) => {
				if (error && outputChannel) {
					outputChannel.appendLine(`Audio playback error: ${error.message}`);
				}
			});
		}
	} catch (error) {
		if (outputChannel) {
			outputChannel.appendLine(`Failed to play audio: ${error.message}`);
		}
		console.error('Audio playback error:', error);
	}
}

/**
 * Creates and shows a webview panel to display sticker GIFs
 * @param {vscode.ExtensionContext} context
 * @param {string} gifPath - Local file path or URL of the GIF to display
 * @param {boolean} isSuccess - Whether this is a success or failure
 */
function showStickerPanel(context, gifPath, isSuccess) {
	const config = vscode.workspace.getConfiguration('codeReactions');
	const displayDuration = config.get('displayDuration', 3000);

	// Get audio file path for success or failure cases (if enabled)
	let audioPath = null;
	if (config.get('enableAudio', true)) {
		if (isSuccess) {
			audioPath = config.get('successAudioUrl', 'success.mp3');
		} else {
			audioPath = config.get('failureAudioUrl', 'failure.mp3');
		}
	}

	// Create or reveal the panel
	if (!stickerPanel) {
		stickerPanel = vscode.window.createWebviewPanel(
			'stickerPanel',
			isSuccess ? '🎉 Success!' : '😢 Failed',
			vscode.ViewColumn.Beside,
			{
				enableScripts: true,
				retainContextWhenHidden: false,
				localResourceRoots: [
					vscode.Uri.file(path.join(context.extensionPath, 'stickers')),
					vscode.Uri.file(path.join(context.extensionPath, 'audio'))
				]
			}
		);

		// Handle panel disposal
		stickerPanel.onDidDispose(() => {
			stickerPanel = undefined;
		}, null, context.subscriptions);

		// Handle messages from webview
		stickerPanel.webview.onDidReceiveMessage(
			message => {
				if (message.command === 'audioReady') {
					// Audio is ready, try to play it
					if (stickerPanel) {
						stickerPanel.webview.postMessage({ command: 'playAudio' });
					}
				}
			},
			null,
			context.subscriptions
		);
	} else {
		stickerPanel.title = isSuccess ? '🎉 Success!' : '😢 Failed';
	}

	// Convert gifPath to webview URI
	const gifUri = getGifUri(context, stickerPanel.webview, gifPath);
	
	// Convert audio path to webview URI if provided (for webview fallback)
	let audioUri = null;
	if (audioPath) {
		audioUri = getFileUri(context, stickerPanel.webview, audioPath, 'audio');
		
		// Play audio from Node.js side (bypasses browser autoplay restrictions!)
		const extensionPath = context.extensionPath;
		const audioFilePath = path.join(extensionPath, 'audio', audioPath);
		
		if (fs.existsSync(audioFilePath)) {
			// Play audio using system default player (works for both success and failure)
			playAudioFile(audioFilePath, outputChannel);
		} else {
			if (outputChannel) {
				outputChannel.appendLine(`WARNING: Audio file NOT found at: ${audioFilePath}`);
				outputChannel.appendLine(`Looking for ${isSuccess ? 'success' : 'failure'} audio: ${audioPath}`);
			}
		}
		
		// Debug: log audio path resolution
		if (outputChannel) {
			outputChannel.appendLine(`${isSuccess ? 'Success' : 'Failure'} audio path: ${audioPath}`);
			outputChannel.appendLine(`Audio URI: ${audioUri}`);
		}
	}

	// Set the webview content
	stickerPanel.webview.html = getWebviewContent(gifUri, isSuccess, audioUri);

	// Try to trigger audio playback via message after a short delay
	if (audioUri && !isSuccess) {
		setTimeout(() => {
			if (stickerPanel) {
				stickerPanel.webview.postMessage({ command: 'playAudio' });
			}
		}, 300);
	}

	// Auto-close after duration if set
	if (displayDuration > 0) {
		setTimeout(() => {
			if (stickerPanel) {
				stickerPanel.dispose();
			}
		}, displayDuration);
	}
}

/**
 * Generates HTML content for the webview
 * @param {string} gifUrl - URL of the GIF to display
 * @param {boolean} isSuccess - Whether this is a success or failure
 * @param {string|null} audioUrl - URL of the audio file to play (for failure cases)
 */
function getWebviewContent(gifUrl, isSuccess, audioUrl = null) {
	return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>${isSuccess ? 'Success!' : 'Failed'}</title>
	<style>
		body {
			margin: 0;
			padding: 0;
			display: flex;
			align-items: center;
			justify-content: center;
			height: 100vh;
			background: transparent;
			overflow: hidden;
		}
		.sticker {
			max-width: 300px;
			max-height: 300px;
			width: auto;
			height: auto;
			display: block;
		}
		@keyframes fadeIn {
			from { opacity: 0; transform: scale(0.8); }
			to { opacity: 1; transform: scale(1); }
		}
		.sticker {
			animation: fadeIn 0.5s ease-out;
		}
	</style>
</head>
<body>
	<img src="${gifUrl}" alt="${isSuccess ? 'Success' : 'Failed'}" class="sticker" />
	${audioUrl ? `
	<audio id="failureAudio" preload="auto" style="display: none;" src="${audioUrl}">
		<source src="${audioUrl}" type="audio/mpeg">
		<source src="${audioUrl}" type="audio/mp3">
		<source src="${audioUrl}" type="audio/wav">
		<source src="${audioUrl}" type="audio/ogg">
	</audio>
	<script>
		const vscode = acquireVsCodeApi();
		(function() {
			console.log('=== AUDIO DEBUG START ===');
			console.log('Audio URL provided:', '${audioUrl}');
			
			const audio = document.getElementById('failureAudio');
			if (!audio) {
				console.error('ERROR: Audio element not found!');
				return;
			}
			
			console.log('Audio element found');
			audio.volume = 0.7;
			
			// Create a silent audio to unlock autoplay
			const unlockAudio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=');
			unlockAudio.volume = 0.01;
			
			// Try to unlock autoplay by playing silent audio
			function unlockAutoplay() {
				const playPromise = unlockAudio.play();
				if (playPromise !== undefined) {
					playPromise.then(function() {
						console.log('✅ Autoplay unlocked!');
						unlockAudio.pause();
						// Now try to play the real audio
						setTimeout(function() {
							tryPlayRealAudio();
						}, 100);
					}).catch(function(error) {
						console.log('Autoplay unlock failed:', error.name);
						// Still try to play the real audio
						tryPlayRealAudio();
					});
				}
			}
			
			// Try to play the real audio
			function tryPlayRealAudio() {
				console.log('Attempting to play real audio, readyState:', audio.readyState);
				const playPromise = audio.play();
				if (playPromise !== undefined) {
					playPromise.then(function() {
						console.log('✅ Real audio playing successfully!');
					}).catch(function(error) {
						console.error('❌ Real audio play failed:', error.name, error.message);
					});
				}
			}
			
			// Set up event listeners
			audio.addEventListener('loadstart', function() {
				console.log('Audio load started');
			});
			
			audio.addEventListener('loadedmetadata', function() {
				console.log('Audio metadata loaded, duration:', audio.duration);
			});
			
			audio.addEventListener('loadeddata', function() {
				console.log('Audio data loaded, readyState:', audio.readyState);
				tryPlay();
				notifyReady();
			});
			
			audio.addEventListener('canplay', function() {
				console.log('Audio can play, readyState:', audio.readyState);
				tryPlay();
			});
			
			audio.addEventListener('canplaythrough', function() {
				console.log('Audio can play through');
				tryPlay();
				notifyReady();
			});
			
			audio.addEventListener('error', function(e) {
				console.error('Audio error:', e);
				console.error('Error code:', audio.error ? audio.error.code : 'unknown');
				console.error('Error message:', audio.error ? audio.error.message : 'unknown');
			});
			
			function tryPlay() {
				console.log('Attempting to play audio, readyState:', audio.readyState);
				console.log('Audio src:', audio.src);
				console.log('Audio currentSrc:', audio.currentSrc);
				
				// Try to play regardless of readyState (browser will handle it)
				const playPromise = audio.play();
				if (playPromise !== undefined) {
					playPromise.then(function() {
						console.log('✅ Audio playing successfully!');
					}).catch(function(error) {
						console.error('❌ Audio play failed:', error.name, error.message);
						console.log('Error details:', error);
						// Don't give up - will retry on events or user interaction
					});
				} else {
					console.log('Play promise is undefined, trying direct play');
					try {
						audio.play();
					} catch(e) {
						console.error('Direct play failed:', e);
					}
				}
			}
			
			// Listen for messages from extension to play audio
			window.addEventListener('message', function(event) {
				const message = event.data;
				if (message.command === 'playAudio') {
					console.log('Received playAudio command from extension');
					unlockAutoplay();
					tryPlay();
				}
			});

			// Notify extension when audio is ready
			function notifyReady() {
				try {
					vscode.postMessage({ command: 'audioReady' });
				} catch(e) {
					console.log('Could not send message:', e);
				}
			}

			// Try to unlock autoplay immediately
			setTimeout(function() {
				console.log('Initial unlock attempt (100ms)');
				unlockAutoplay();
			}, 100);
			
			// Try multiple times with increasing delays
			setTimeout(function() {
				console.log('Initial play attempt (200ms), readyState:', audio.readyState);
				unlockAutoplay();
				tryPlay();
			}, 200);
			
			setTimeout(function() {
				console.log('Second play attempt (500ms), readyState:', audio.readyState);
				unlockAutoplay();
				tryPlay();
			}, 500);
			
			setTimeout(function() {
				console.log('Third play attempt (1000ms), readyState:', audio.readyState);
				unlockAutoplay();
				tryPlay();
			}, 1000);

			// More aggressive attempts
			setTimeout(function() {
				console.log('Fourth play attempt (1500ms), readyState:', audio.readyState);
				unlockAutoplay();
				tryPlay();
			}, 1500);

			setTimeout(function() {
				console.log('Fifth play attempt (2000ms), readyState:', audio.readyState);
				unlockAutoplay();
				tryPlay();
			}, 2000);
			
			// Fallback: play on any user interaction (multiple events)
			const playOnInteraction = function(eventType) {
				return function() {
					console.log('User interaction detected (' + eventType + '), attempting to play');
					console.log('Audio readyState:', audio.readyState);
					audio.play().then(function() {
						console.log('✅ Audio playing after user interaction (' + eventType + ')!');
					}).catch(function(err) {
						console.error('❌ Interaction-triggered play failed (' + eventType + '):', err);
					});
				};
			};
			
			// Add multiple interaction listeners
			document.addEventListener('click', playOnInteraction('click'), { once: false });
			document.addEventListener('mousedown', playOnInteraction('mousedown'), { once: false });
			document.addEventListener('mouseup', playOnInteraction('mouseup'), { once: false });
			document.addEventListener('touchstart', playOnInteraction('touchstart'), { once: false });
			
			// Also try when container is clicked
			const container = document.querySelector('.container');
			if (container) {
				container.addEventListener('click', playOnInteraction('container-click'), { once: false });
			}
			
			
			// Log final state
			setTimeout(function() {
				console.log('=== AUDIO DEBUG END ===');
				console.log('Final readyState:', audio.readyState);
				console.log('Audio src:', audio.src);
				console.log('Current source:', audio.currentSrc);
			}, 2000);
		})();
	</script>` : ''}
</body>
</html>`;
}

/**
 * Monitors terminal output for success/failure patterns
 * Note: VS Code API doesn't provide direct access to terminal output,
 * so we use task monitoring as the primary method. This function
 * sets up terminal state tracking as a fallback.
 * @param {vscode.ExtensionContext} context
 */
function monitorTerminalOutput(context) {
	// Track active terminals
	const terminalStates = new Map();
	
	// Monitor when terminals are created
	const terminalOpenDisposable = vscode.window.onDidOpenTerminal((terminal) => {
		terminalStates.set(terminal, { created: Date.now() });
	});

	// Monitor when terminals are closed (might indicate command completion)
	const terminalCloseDisposable = vscode.window.onDidCloseTerminal((terminal) => {
		terminalStates.delete(terminal);
	});

	context.subscriptions.push(terminalOpenDisposable, terminalCloseDisposable);
}

/**
 * Monitors task execution for success/failure
 * @param {vscode.ExtensionContext} context
 */
function monitorTaskExecution(context) {
	// Listen for task process end events (this provides exit codes)
	const taskProcessDisposable = vscode.tasks.onDidEndTaskProcess((e) => {
		const config = vscode.workspace.getConfiguration('codeReactions');
		if (!config.get('enabled', true)) return;

		if (e.execution) {
			const exitCode = e.exitCode;
			const isSuccess = exitCode === 0 || exitCode === undefined;

			if (isSuccess) {
				const successGif = config.get('successGifUrl', 'success.gif');
				showStickerPanel(context, successGif, true);
			} else {
				const failureGif = config.get('failureGifUrl', 'failure.gif');
				showStickerPanel(context, failureGif, false);
			}
		}
	});

	context.subscriptions.push(taskExecutionDisposable, taskProcessDisposable);
}

/**
 * Monitors debug sessions for code execution
 * @param {vscode.ExtensionContext} context
 */
function monitorDebugSessions(context) {
	// Listen for debug session termination
	const debugDisposable = vscode.debug.onDidTerminateDebugSession((session) => {
		const config = vscode.workspace.getConfiguration('codeReactions');
		if (!config.get('enabled', true)) return;

		// Check if debug session ended successfully
		// Debug sessions don't always have exit codes, so we'll check if it ended normally
		if (session && !session.configuration) {
			// Session ended, assume success for now
			// You can enhance this by checking session.state
		}
	});

	context.subscriptions.push(debugDisposable);
}


/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
	try {
		// Log to both console and output channel for better visibility
		console.log('Code Reactions extension is now active!');
		
		// Create output channel for extension logs
		outputChannel = vscode.window.createOutputChannel('Code Reactions');
		outputChannel.appendLine('Code Reactions extension is now active!');
		outputChannel.show(true); // Show the output channel
		context.subscriptions.push(outputChannel);

		const config = vscode.workspace.getConfiguration('codeReactions');
		
		if (!config.get('enabled', true)) {
			const message = 'Code Reactions extension is disabled';
			console.log(message);
			outputChannel.appendLine(message);
			return;
		}

		// Register commands FIRST (before other monitoring)
		// Test success GIF command
		const testSuccessDisposable = vscode.commands.registerCommand('codeReactions.testSuccess', function () {
			try {
				const config = vscode.workspace.getConfiguration('codeReactions');
				const successGif = config.get('successGifUrl', 'success.gif');
				showStickerPanel(context, successGif, true);
				vscode.window.showInformationMessage('🎉');
			} catch (error) {
				vscode.window.showErrorMessage(`Error showing success GIF: ${error.message}`);
				console.error('Error in testSuccess command:', error);
				outputChannel.appendLine(`Error in testSuccess: ${error.message}`);
			}
		});

		// Test failure GIF command
		const testFailureDisposable = vscode.commands.registerCommand('codeReactions.testFailure', function () {
			try {
				const config = vscode.workspace.getConfiguration('codeReactions');
				const failureGif = config.get('failureGifUrl', 'failure.gif');
				showStickerPanel(context, failureGif, false);
				vscode.window.showInformationMessage('😢');
			} catch (error) {
				vscode.window.showErrorMessage(`Error showing failure GIF: ${error.message}`);
				console.error('Error in testFailure command:', error);
				outputChannel.appendLine(`Error in testFailure: ${error.message}`);
			}
		});

		context.subscriptions.push(testSuccessDisposable, testFailureDisposable);
		outputChannel.appendLine('Commands registered successfully!');

		// Monitor task execution (this catches most code runs)
		monitorTaskExecution(context);

		// Monitor debug sessions
		monitorDebugSessions(context);

		// Monitor terminal output (limited due to API constraints)
		monitorTerminalOutput(context);

		// Show welcome message
		vscode.window.showInformationMessage('Code Reactions is active! Run your code to see fun stickers! 🎉');
		outputChannel.appendLine('Extension fully activated!');
	} catch (error) {
		console.error('Error activating Code Reactions extension:', error);
		vscode.window.showErrorMessage(`Failed to activate Code Reactions: ${error.message}`);
	}
}

// This method is called when your extension is deactivated
function deactivate() {
	if (stickerPanel) {
		stickerPanel.dispose();
	}
}

module.exports = {
	activate,
	deactivate
}
