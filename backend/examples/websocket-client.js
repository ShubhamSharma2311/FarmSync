// Frontend WebSocket Client Example for FarmSync
// This demonstrates how farmers and consumers can receive real-time MSP updates

class FarmSyncSocket {
  constructor(token, userRole) {
    this.token = token;
    this.userRole = userRole;
    this.socket = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  // Initialize WebSocket connection
  connect() {
    this.socket = io('ws://localhost:3000', {
      auth: {
        token: this.token
      }
    });

    this.setupEventListeners();
  }

  // Setup all event listeners
  setupEventListeners() {
    // Connection events
    this.socket.on('connect', () => {
      console.log('✅ Connected to FarmSync server');
      this.reconnectAttempts = 0;
      
      // Register user
      this.socket.emit('register_user', {
        role: this.userRole
      });

      // Subscribe to MSP updates for specific crops/states
      this.subscribeMSPUpdates(['wheat', 'rice', 'cotton'], ['punjab', 'haryana']);
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
      this.handleReconnect();
    });

    // MSP Data Events
    this.socket.on('msp_data', (data) => {
      this.handleInitialMSPData(data);
    });

    this.socket.on('msp_update', (data) => {
      this.handleMSPUpdate(data);
    });

    // Chat Events
    this.socket.on('new_message', (data) => {
      this.handleNewMessage(data);
    });

    this.socket.on('user_joined_chat', (data) => {
      this.handleUserJoinedChat(data);
    });

    // Marketplace Events
    this.socket.on('new_crop_listing', (data) => {
      this.handleNewListing(data);
    });

    this.socket.on('buyer_interest', (data) => {
      this.handleBuyerInterest(data);
    });

    // System Notifications
    this.socket.on('system_notification', (data) => {
      this.handleSystemNotification(data);
    });

    // Error handling
    this.socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      this.handleReconnect();
    });
  }

  // Subscribe to MSP updates for specific crops and states
  subscribeMSPUpdates(crops, states) {
    this.socket.emit('subscribe_msp', {
      crops,
      states
    });
    console.log(`📊 Subscribed to MSP updates for:`, { crops, states });
  }

  // Handle initial MSP data load
  handleInitialMSPData(data) {
    console.log('📊 Initial MSP Data received:', data);
    
    // Update UI with initial MSP data
    this.updateMSPDisplay(data.data);
    
    // Show notification
    this.showNotification('MSP data loaded successfully', 'success');
  }

  // Handle real-time MSP updates
  handleMSPUpdate(data) {
    console.log('🔄 MSP Update received:', data);
    
    // Update specific crop prices in real-time
    this.updateCropPrice(data.cropName, data.state, data.data);
    
    // Show price change notification
    const message = `💰 Price Update: ${data.cropName} prices updated in ${data.state}`;
    this.showNotification(message, 'info');
    
    // Play notification sound for farmers
    if (this.userRole === 'farmer') {
      this.playNotificationSound();
    }
  }

  // Update crop price display in UI
  updateCropPrice(cropName, state, mspData) {
    // Find the relevant MSP data entry
    const relevantData = mspData.find(item => 
      item.cropName.toLowerCase() === cropName.toLowerCase() && 
      item.state.toLowerCase() === state.toLowerCase()
    );

    if (relevantData) {
      // Update price cards
      const priceCard = document.querySelector(`[data-crop="${cropName}"][data-state="${state}"]`);
      if (priceCard) {
        const mspElement = priceCard.querySelector('.msp-price');
        const marketElement = priceCard.querySelector('.market-price');
        const timestampElement = priceCard.querySelector('.last-updated');

        if (mspElement) mspElement.textContent = `₹${relevantData.mspPrice}`;
        if (marketElement) marketElement.textContent = `₹${relevantData.marketPrice}`;
        if (timestampElement) timestampElement.textContent = new Date().toLocaleString();

        // Add animation to highlight the update
        priceCard.classList.add('price-updated');
        setTimeout(() => priceCard.classList.remove('price-updated'), 2000);
      }
    }
  }

  // Handle new chat messages
  handleNewMessage(data) {
    console.log('💬 New message:', data);
    this.addMessageToChat(data);
    this.updateChatNotification(data.chatRoomId);
  }

  // Handle new crop listings
  handleNewListing(data) {
    if (this.userRole === 'consumer') {
      console.log('📦 New crop listing:', data);
      this.addNewListingToMarketplace(data.listing);
      this.showNotification(`New ${data.listing.cropName} listing available!`, 'success');
    }
  }

  // Handle buyer interest notifications
  handleBuyerInterest(data) {
    if (this.userRole === 'farmer') {
      console.log('🤝 Buyer interest received:', data);
      this.showBuyerInterestNotification(data);
    }
  }

  // Handle system notifications
  handleSystemNotification(data) {
    console.log('📢 System notification:', data);
    this.showNotification(data.message, data.type || 'info');
  }

  // Join a chat room
  joinChat(chatRoomId, participantId) {
    this.socket.emit('join_chat', {
      chatRoomId,
      participantId
    });
  }

  // Send a chat message
  sendMessage(chatRoomId, message, messageType = 'text') {
    this.socket.emit('send_message', {
      chatRoomId,
      message,
      messageType
    });
  }

  // Send buyer interest for a listing
  sendBuyerInterest(listingId, farmerId, message) {
    this.socket.emit('listing_interest', {
      listingId,
      farmerId,
      message
    });
  }

  // Broadcast new listing (for farmers)
  broadcastNewListing(listing) {
    if (this.userRole === 'farmer') {
      this.socket.emit('new_listing', {
        listing
      });
    }
  }

  // UI Helper Methods
  updateMSPDisplay(mspData) {
    const container = document.getElementById('msp-container');
    if (!container) return;

    mspData.forEach(item => {
      const card = this.createMSPCard(item);
      container.appendChild(card);
    });
  }

  createMSPCard(item) {
    const card = document.createElement('div');
    card.className = 'msp-card';
    card.setAttribute('data-crop', item.cropName);
    card.setAttribute('data-state', item.state);
    
    card.innerHTML = `
      <div class="crop-header">
        <h3>${item.cropName}</h3>
        <span class="state-badge">${item.state}</span>
      </div>
      <div class="price-info">
        <div class="price-item">
          <label>MSP Price:</label>
          <span class="msp-price">₹${item.mspPrice}</span>
        </div>
        <div class="price-item">
          <label>Market Price:</label>
          <span class="market-price">₹${item.marketPrice}</span>
        </div>
        <div class="price-trend ${item.marketPrice > item.mspPrice ? 'positive' : 'negative'}">
          ${item.marketPrice > item.mspPrice ? '📈' : '📉'} 
          ${((item.marketPrice - item.mspPrice) / item.mspPrice * 100).toFixed(2)}%
        </div>
      </div>
      <div class="last-updated">${new Date().toLocaleString()}</div>
    `;
    
    return card;
  }

  showNotification(message, type = 'info') {
    // Create or update notification UI
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      notification.remove();
    }, 5000);
  }

  playNotificationSound() {
    // Play a subtle notification sound
    const audio = new Audio('/sounds/notification.mp3');
    audio.volume = 0.3;
    audio.play().catch(e => console.log('Could not play notification sound'));
  }

  handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`🔄 Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect();
      }, Math.pow(2, this.reconnectAttempts) * 1000); // Exponential backoff
    } else {
      console.error('❌ Max reconnection attempts reached');
      this.showNotification('Connection lost. Please refresh the page.', 'error');
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }
}

// Usage Example:
// const farmSync = new FarmSyncSocket(userToken, 'farmer');
// farmSync.connect();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = FarmSyncSocket;
}