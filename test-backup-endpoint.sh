#!/bin/bash
# Test the backup-all endpoint

echo "🧪 Testing backup-all endpoint..."
echo ""

# Create sample conversations data
cat > /tmp/test-conversations.json << 'EOF'
{
  "conversations": [
    {
      "id": "1732567890123",
      "title": "Test Chat 1",
      "messages": [
        {
          "role": "user",
          "content": "Hello"
        }
      ],
      "timestamp": 1732567890123
    },
    {
      "id": "1732567890456",
      "title": "Test Chat 2",
      "messages": [
        {
          "role": "user",
          "content": "Hi there"
        }
      ],
      "timestamp": 1732567890456
    }
  ]
}
EOF

echo "📤 Sending 2 test conversations to backup-all endpoint..."
curl -X POST http://localhost:3001/api/backup/backup-all \
  -H "Content-Type: application/json" \
  -d @/tmp/test-conversations.json \
  -s | python3 -m json.tool

echo ""
echo "📊 Checking updated status..."
curl -s http://localhost:3001/api/backup/status | python3 -m json.tool

echo ""
echo "📁 Files in backup directory:"
ls -lh /home/pc-ll/claude-chatbot/backups/conversations/

echo ""
echo "✅ Test complete!"
