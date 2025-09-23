# 🌾 FarmSync Chat Integration Guide

## Simple Buyer-Farmer Chat Flow

### Overview
The chat functionality is seamlessly integrated into the marketplace. When a buyer finds an interesting crop listing, they can instantly contact the farmer with just one click.

## API Endpoints

### 1. Browse Crops with Chat Info
```
GET /api/marketplace/yield/listings
```

**Response includes chat availability:**
```json
{
  "success": true,
  "data": {
    "listings": [
      {
        "_id": "crop_id",
        "cropName": "wheat",
        "variety": "HD-2967",
        "quantity": 100,
        "pricePerUnit": 2500,
        "farmerId": {
          "name": "Ramesh Kumar",
          "phone": "+91-9876543210"
        },
        "location": {
          "state": "Punjab",
          "district": "Ludhiana"
        },
        "chatInfo": {
          "canContact": true,
          "hasExistingChat": false,
          "chatRoomId": null
        }
      }
    ]
  }
}
```

### 2. Contact Farmer (Start Chat)
```
POST /api/marketplace/yield/{listing_id}/chat
```

**What happens:**
- ✅ Creates a chat room between buyer and farmer
- ✅ Sends automatic intro message about the crop
- ✅ Increments listing contact count
- ✅ Returns chat room details

**Response:**
```json
{
  "success": true,
  "message": "Chat started successfully! You can now discuss the crop details with the farmer.",
  "data": {
    "chatRoom": {
      "_id": "chat_room_id",
      "farmerId": { "name": "Ramesh Kumar" },
      "consumerId": { "name": "Buyer Name" },
      "listingId": { "cropName": "wheat" }
    },
    "initialMessage": {
      "message": "Hi! I'm interested in your wheat (HD-2967) - 100 units at ₹2500/unit. Could you provide more details?"
    }
  }
}
```

### 3. View Your Private Chats
```
GET /api/marketplace/my-chats
```

**🔒 STRICT PRIVACY: Users only see their own conversations**

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "chatRoomId": "chat_room_id",
      "userRole": "buyer",
      "otherParticipant": {
        "id": "farmer_id",
        "name": "Ramesh Kumar",
        "phone": "+91-9876543210"
      },
      "cropInfo": {
        "cropName": "wheat",
        "variety": "HD-2967",
        "quantity": 100,
        "pricePerUnit": 2500,
        "location": { "state": "Punjab", "district": "Ludhiana" }
      },
      "lastMessage": {
        "content": "Yes, the wheat is of premium quality...",
        "createdAt": "2024-01-20T10:30:00Z",
        "isFromMe": false
      },
      "unreadCount": 2,
      "status": "active"
    }
  ],
  "privacy": "✅ You can only see chats you are participating in",
  "totalChats": 3,
  "buyerChats": 2,
  "farmerChats": 1
}
```

## Frontend Integration Example

### Crop Listing Card with Chat Button
```html
<div class="crop-card">
  <h3>{{cropName}} - {{variety}}</h3>
  <p>₹{{pricePerUnit}}/unit | {{quantity}} units available</p>
  <p>📍 {{location.district}}, {{location.state}}</p>
  
  <!-- Contact Button -->
  <button 
    v-if="chatInfo.canContact" 
    @click="contactFarmer(cropId)"
    class="contact-btn">
    {{chatInfo.hasExistingChat ? 'Continue Chat' : 'Contact Farmer'}}
  </button>
</div>
```

### JavaScript Function
```javascript
async function contactFarmer(listingId) {
  try {
    const response = await fetch(`/api/marketplace/yield/${listingId}/chat`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    
    if (data.success) {
      // Redirect to chat page or open chat modal
      window.location.href = `/chat/${data.data.chatRoom._id}`;
      // OR
      openChatModal(data.data.chatRoom._id);
    }
  } catch (error) {
    alert('Error starting chat with farmer');
  }
}
```

## User Experience Flow

1. **Buyer browses crops** → Sees "Contact Farmer" button
2. **Clicks Contact Farmer** → Auto-creates chat room
3. **Gets intro message** → "Hi! I'm interested in your wheat..."
4. **Real-time chat** → Buyer and farmer discuss details
5. **Deal completion** → Price negotiation, delivery terms

## Key Features

### ✅ Automatic Context
- Chat starts with crop details automatically included
- No need to explain what crop they're interested in

### ✅ Simple UI Integration
- Single button: "Contact Farmer"
- Shows if chat already exists: "Continue Chat"
- Chat availability check built-in

### ✅ Real-time Updates
- Instant messaging via WebSocket
- Typing indicators
- Message read status

### ✅ Smart Organization
- All buyer chats in one place
- Shows last message and unread count
- Links back to original crop listing

## 🔒 Security & Privacy Features

### STRICT PRIVACY CONTROLS:
- ✅ **JWT authentication required** - No unauthorized access
- ✅ **Users only see their own chats** - Zero access to other users' conversations  
- ✅ **Farmers can't contact their own listings** - Prevents self-messaging
- ✅ **Role-based chat access** - Clear buyer/farmer distinction
- ✅ **Chat room verification** - Users verified as participants before accessing messages
- ✅ **Listing ownership checks** - Cannot chat about non-existent or unavailable crops
- ✅ **Phone numbers only in authorized chats** - Contact info protected

### SECURITY MEASURES:
- 🛡️ **Chat room isolation** - Each conversation is completely separate
- 🛡️ **Message ownership verification** - Users can only delete/edit their own messages  
- 🛡️ **Access control checks** - Multiple verification layers before chat creation
- 🛡️ **Status validation** - Only available listings can be contacted
- 🛡️ **Participant validation** - System ensures only 2 authorized users per chat

### WHAT USERS CANNOT ACCESS:
- ❌ **Other users' conversations** - Completely invisible and inaccessible
- ❌ **Chat rooms they're not part of** - Cannot view, join, or message
- ❌ **Messages from other chats** - Zero cross-chat data leakage
- ❌ **Contact info of non-participants** - Phone/email only visible in active chats
- ❌ **Deleted or unavailable listings** - Cannot initiate contact with removed crops
- ❌ **System admin chats** - No backdoor access to private conversations

## Complete Chat API Routes

For full messaging functionality, use the dedicated chat routes:
- `GET /api/chat/rooms` - All chat rooms
- `GET /api/chat/rooms/{id}/messages` - Chat messages
- `POST /api/chat/rooms/{id}/messages` - Send message
- `PUT /api/chat/messages/{id}` - Edit message
- `DELETE /api/chat/messages/{id}` - Delete message

The marketplace integration provides the **entry point**, while full chat features are available through the chat API.