#!/bin/bash

# Start both frontend and backend servers

echo "🚀 Starting Claude Chatbot Pro..."
echo ""

# Start backend server
echo "📡 Starting backend server on port 3001..."
node server.js &
BACKEND_PID=$!

# Wait a moment for backend to start
sleep 2

# Check if backend is running
if curl -s http://localhost:3001/health > /dev/null; then
    echo "✅ Backend server running on http://localhost:3001"
else
    echo "❌ Backend server failed to start"
    exit 1
fi

echo ""
echo "🎨 Starting frontend on port 5173..."
echo ""

# Start frontend (this will keep running in foreground)
npm run dev

# When npm run dev exits, kill the backend
kill $BACKEND_PID 2>/dev/null
