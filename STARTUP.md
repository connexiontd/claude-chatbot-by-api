# 🚀 Quick Start Guide

## Starting the Application

You need **TWO servers** running:
1. **Backend Server** (port 3001) - For PC Tools and Self-Improvement
2. **Frontend** (port 5173) - The React app

### Method 1: One Command (Easiest)

```bash
./start.sh
```

This starts both servers automatically!

### Method 2: Two Terminals

**Terminal 1 - Backend:**
```bash
npm run server
```

You should see:
```
Command execution server running on http://localhost:3001
Ready to receive commands from Claude chatbot
🤖 Self-Improvement Mode: ENABLED
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

You should see:
```
VITE v7.2.2  ready in 201 ms
➜  Local:   http://localhost:5173/
```

### Method 3: One Terminal (Background)

```bash
npm run dev:all
```

## Verifying Everything is Running

### Check Backend (Port 3001)

Open a new terminal and run:
```bash
curl http://localhost:3001/health
```

Should return:
```json
{"status":"ok","timestamp":"..."}
```

### Check Frontend (Port 5173)

Open your browser to: http://localhost:5173

You should see the Claude Chat interface!

## Troubleshooting

### "Backend not available" error

**Problem**: Port 3001 not responding

**Solution**:
```bash
# Check if backend is running
curl http://localhost:3001/health

# If not running, start it:
npm run server

# Or use the startup script:
./start.sh
```

### "Port 3001 already in use"

**Problem**: Another process is using port 3001

**Solution**:
```bash
# Find what's using port 3001
lsof -i :3001

# Kill the process (replace PID with actual number)
kill -9 <PID>

# Then start backend again
npm run server
```

### Frontend shows but tools don't work

**Problem**: Backend not running

**Checklist**:
1. ✅ Open http://localhost:3001/health in browser
2. ✅ Should see: `{"status":"ok",...}`
3. ✅ If not, start backend: `npm run server`
4. ✅ Check terminal for error messages

### Self-Improvement gives 400 error

**Fixed!** The message structure has been corrected. Make sure:
1. Backend is running on port 3001
2. Refresh the frontend page (Ctrl+R or Cmd+R)
3. Try enabling Self-Improvement mode again

## Current Status

**Backend**: ✅ Running on http://localhost:3001
**Frontend**: Run `npm run dev` to start on http://localhost:5173

## What Each Server Does

### Backend Server (Port 3001)

Handles:
- Bash command execution
- File operations (read/write)
- System info queries
- Claude Code execution (Self-Improvement)
- Application restart

### Frontend (Port 5173)

The React app:
- Chat interface
- Message streaming
- File uploads
- Voice recording
- Settings panel
- Artifacts display

## Next Steps

1. **Start both servers** using one of the methods above
2. **Open** http://localhost:5173 in your browser
3. **Configure** your Claude API key in Settings
4. **Try** PC Tools or Self-Improvement mode!

---

**Need help?** Check the main README.md or FEATURES.md for detailed documentation.
